"""Export the trained ConvNeXt-T checkpoint to one ONNX file for the browser app.

    python webapp_tools/export_onnx.py convnext_tiny_seed42.pt docs/model

The checkpoint comes from notebook 14 of https://github.com/mdnafijulislam/bean-paper. The exported graph takes a
224 x 224 RGB image (uint8) and returns

    logits  (1, 10)        class scores
    cams    (1, 10, 7, 7)  LayerCAM of every class, before scaling to [0, 1]
    scope   (1,)           above 0: the photo shows hyacinth bean or bottle gourd (scope_check.py)

LayerCAM needs the gradient of a class score with respect to a 7 x 7 feature map. Here that map is the output of the last
stage. (On our test photos the maps of the last depthwise convolution often sat on the border of the photo, and blurring the
places they mark lowered the score less.) After the last stage come only average pooling, layer norm and a linear layer, so
the gradient has a closed form. It is written into the graph, and the browser needs no automatic differentiation. The
script compares it with PyTorch autograd.

Large weights are stored as int8, one scale per output channel, and turned back into float32 when the app loads the
model. The download is a quarter of the float32 file, and the calculation itself stays in float32.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import timm
import torch
import torch.nn as nn
import torch.nn.functional as F
from onnx import TensorProto, helper, numpy_helper

TIMM_NAME, FILE = "convnext_tiny.fb_in1k", "convnext_layercam.onnx"
RUNTIME, RUNTIME_VERSION = Path(__file__).resolve().parents[1] / "docs/vendor/ort-wasm-simd-threaded.wasm", "1.31.1"   # onnxruntime-web


class WithLayerCAM(nn.Module):
    """uint8 NHWC image -> (logits, LayerCAM of all classes, bean-or-gourd score)."""

    def __init__(self, net: nn.Module, mean, std, scope: dict):
        super().__init__()
        assert isinstance(net.norm_pre, nn.Identity) and isinstance(net.head.pre_logits, nn.Identity), "unexpected ConvNeXt layout"
        self.body, self.norm, self.fc = nn.Sequential(net.stem, net.stages), net.head.norm, net.head.fc
        self.register_buffer("mean", torch.tensor(mean).view(1, 3, 1, 1) * 255)
        self.register_buffer("std", torch.tensor(std).view(1, 3, 1, 1) * 255)
        self.register_buffer("scope_weight", torch.tensor(scope["weight"]).view(1, -1))
        self.register_buffer("scope_bias", torch.tensor([scope["bias"]]))

    def forward(self, image: torch.Tensor):
        a = self.body((image.permute(0, 3, 1, 2).float() - self.mean) / self.std)      # target layer, (1, 768, 7, 7)
        x = a.mean((2, 3))
        d = x - x.mean(-1, keepdim=True)                                               # layer norm, written out
        inv = 1 / torch.sqrt((d * d).mean(-1, keepdim=True) + self.norm.eps)
        z = d * inv
        f = z * self.norm.weight + self.norm.bias
        logits = self.fc(f)
        scope = (f * self.scope_weight).sum(-1) / torch.sqrt((f * f).sum(-1)) + self.scope_bias
        # d logit_c / d a: back through the linear layer, the layer norm and the mean over 49 positions; same at all positions
        g = self.fc.weight * self.norm.weight                                          # (10, 768)
        g = inv * (g - g.mean(-1, keepdim=True) - z * (g * z).mean(-1, keepdim=True)) / 49
        cams = F.relu(torch.matmul(F.relu(g), a.flatten(2)[0])).view(1, -1, 7, 7)
        return logits, cams, scope


def autograd_layercam(net: nn.Module, x: torch.Tensor) -> np.ndarray:
    """Reference: LayerCAM with a hook and autograd, for every class."""
    store = {}
    h = net.stages.register_forward_hook(lambda m, i, o: store.__setitem__("a", o))
    out = net(x)
    h.remove()
    a = store["a"]
    cams = [F.relu((F.relu(torch.autograd.grad(out[0, c], a, retain_graph=True)[0]) * a).sum(1))[0].detach().numpy()
            for c in range(out.shape[1])]
    return np.stack(cams)


def to_int8_storage(model: onnx.ModelProto) -> onnx.ModelProto:
    """Store large float32 weights as int8 times one scale per output channel (folded to float32 when the session is created)."""
    graph, extra = model.graph, []
    transposed = {i for n in graph.node if n.op_type == "MatMul" for i in n.input}         # (in, out) instead of (out, in)
    for init in list(graph.initializer):
        if init.data_type != TensorProto.FLOAT or np.prod(init.dims) < 30000:               # small layers stay float32
            continue
        w, name = numpy_helper.to_array(init), init.name
        axis = w.ndim - 1 if name in transposed else 0
        scale = np.abs(w).max(tuple(k for k in range(w.ndim) if k != axis), keepdims=True) / 127
        scale = np.where(scale == 0, 1, scale).astype(np.float32)
        graph.initializer.remove(init)
        graph.initializer.append(numpy_helper.from_array(np.round(w / scale).astype(np.int8), name + "_i8"))
        graph.initializer.append(numpy_helper.from_array(scale, name + "_scale"))
        extra += [helper.make_node("Cast", [name + "_i8"], [name + "_f"], to=TensorProto.FLOAT, name="cast_" + name),
                  helper.make_node("Mul", [name + "_f", name + "_scale"], [name], name="scale_" + name)]
    nodes = extra + list(graph.node)
    del graph.node[:]
    graph.node.extend(nodes)
    onnx.checker.check_model(model)
    return model


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("checkpoint")
    ap.add_argument("out")
    args = ap.parse_args()
    ck = torch.load(args.checkpoint, map_location="cpu", weights_only=True)
    assert ck["timm_name"] == TIMM_NAME, ck["timm_name"]
    net = timm.create_model(TIMM_NAME, pretrained=False, num_classes=10, drop_rate=0.3)
    net.load_state_dict(ck["state_dict"])
    net.eval()
    cfg, classes = ck["data_config"], list(ck["classes"])
    scope = json.loads((Path(__file__).resolve().parent / "scope_weights.json").read_text())
    wrap = WithLayerCAM(net, cfg["mean"], cfg["std"], scope).eval()

    img = torch.randint(0, 256, (1, 224, 224, 3), dtype=torch.uint8, generator=torch.Generator().manual_seed(1))
    x = (img.permute(0, 3, 1, 2).float() / 255 - torch.tensor(cfg["mean"]).view(1, 3, 1, 1)) / torch.tensor(cfg["std"]).view(1, 3, 1, 1)
    with torch.no_grad():
        logits, cams, score = wrap(img)
        f = F.normalize(net.forward_head(net.forward_features(x), pre_logits=True))[0]
        assert abs(float(score[0]) - float(f @ torch.tensor(scope["weight"])) - scope["bias"]) < 1e-3
        ref = net(x)
    err_logit = float((logits - ref).abs().max())
    ref_cam = autograd_layercam(net, x)
    err_cam = float(np.abs(cams.numpy()[0] - ref_cam).max() / max(ref_cam.max(), 1e-12))
    print(f"logits: max difference {err_logit:.2e}; LayerCAM closed form vs autograd: relative difference {err_cam:.2e}")
    assert err_logit < 1e-3 and err_cam < 1e-3

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    path = out / FILE
    torch.onnx.export(wrap, (img,), str(path), input_names=["image"], output_names=["logits", "cams", "scope"], opset_version=18,
                      dynamo=True, external_data=False)
    size32 = path.stat().st_size
    model = onnx.load(str(path))
    feed = {"image": img.numpy()}
    a = ort.InferenceSession(model.SerializeToString(), providers=["CPUExecutionProvider"]).run(None, feed)
    onnx.save(to_int8_storage(model), str(path))
    b = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"]).run(None, feed)
    print(f"float32 file {size32 / 1e6:.2f} MB, int8 file {path.stat().st_size / 1e6:.2f} MB, "
          f"logit difference ONNX-PyTorch {np.abs(a[0] - ref.numpy()).max():.2e}, int8-float32 {np.abs(a[0] - b[0]).max():.2e}")
    meta = {"model": TIMM_NAME, "checkpoint_sha256": hashlib.sha256(Path(args.checkpoint).read_bytes()).hexdigest(),
            "classes": classes, "file": path.name, "bytes": path.stat().st_size, "float32_bytes": size32,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "runtime_version": RUNTIME_VERSION, "runtime_bytes": RUNTIME.stat().st_size}
    (out / "model.json").write_text(json.dumps(meta, indent=1) + "\n")


if __name__ == "__main__":
    main()
