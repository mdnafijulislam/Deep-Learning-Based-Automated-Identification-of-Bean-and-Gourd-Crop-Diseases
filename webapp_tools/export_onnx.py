"""Export the trained ConvNeXt-T checkpoint to one ONNX file for the browser app.

    python webapp_tools/export_onnx.py convnext_tiny_seed42.pt docs/model

The checkpoint comes from notebook 14 of https://github.com/mdnafijulislam/bean-paper. The exported graph takes a
224 x 224 RGB image (uint8) and a mask of the classes that may be shown (all ones, or the classes of one crop), and returns

    logits  (1, 10)    class scores
    cam     (1, 7, 7)  LayerCAM of the best allowed class, before scaling to [0, 1]

LayerCAM needs the gradient of the class score with respect to the last convolution (the depthwise convolution of the last
block, the layer used in the paper). After it come only layer norms, two linear layers with GELU, a skip connection and
average pooling, so the gradient has a closed form. It is written into the graph, and the browser needs no automatic
differentiation. The script compares it with PyTorch autograd.

Large weights are stored as int8, one scale per output channel, and turned back into float32 when the app loads the
model. The download is a quarter of the float32 file, and the calculation itself stays in float32.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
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


def norm(x: torch.Tensor, ln: nn.Module):
    """Layer norm over the last axis: (output, normalised input, 1 / standard deviation)."""
    d = x - x.mean(-1, keepdim=True)
    inv = 1 / torch.sqrt((d * d).mean(-1, keepdim=True) + ln.eps)
    z = d * inv
    return z * ln.weight + ln.bias, z, inv


def norm_back(g: torch.Tensor, ln: nn.Module, z: torch.Tensor, inv: torch.Tensor) -> torch.Tensor:
    """Gradient before the layer norm from the gradient after it."""
    g = g * ln.weight
    return inv * (g - g.mean(-1, keepdim=True) - z * (g * z).mean(-1, keepdim=True))


class WithLayerCAM(nn.Module):
    """uint8 NHWC image, allowed classes -> (logits, LayerCAM of the best allowed class)."""

    def __init__(self, net: nn.Module, mean, std):
        super().__init__()
        last = net.stages[-1]
        self.stem = nn.Sequential(net.stem, *net.stages[:-1], last.downsample, *last.blocks[:-1])
        self.block, self.head_norm, self.fc = last.blocks[-1], net.head.norm, net.head.fc
        b = self.block
        assert not b.use_conv_mlp and b.gamma is not None and type(b.mlp.act).__name__ == "GELU"
        assert isinstance(net.norm_pre, nn.Identity) and isinstance(net.head.pre_logits, nn.Identity), "unexpected ConvNeXt layout"
        self.register_buffer("mean", torch.tensor(mean).view(1, 3, 1, 1) * 255)
        self.register_buffer("std", torch.tensor(std).view(1, 3, 1, 1) * 255)

    def forward(self, image: torch.Tensor, allowed: torch.Tensor):
        x = self.stem((image.permute(0, 3, 1, 2).float() - self.mean) / self.std)
        b = self.block
        a = b.conv_dw(x).permute(0, 2, 3, 1)                                   # target layer, (1, 7, 7, 768)
        h, z1, s1 = norm(a, b.norm)
        u = b.mlp.fc1(h)
        y = b.gamma * b.mlp.fc2(F.gelu(u)) + x.permute(0, 2, 3, 1)
        p, z2, s2 = norm(y.mean((1, 2)), self.head_norm)
        logits = self.fc(p)
        # gradient of the best allowed class, step by step back to the target layer
        best = (logits - (1 - allowed) * 1e6).argmax(1)
        g = norm_back(self.fc.weight[best], self.head_norm, z2, s2) / 49       # the same at all 49 positions
        g = torch.matmul(g * b.gamma, b.mlp.fc2.weight).view(1, 1, 1, -1)
        g = g * (0.5 * (1 + torch.erf(u / math.sqrt(2))) + u * torch.exp(-u * u / 2) / math.sqrt(2 * math.pi))   # GELU'
        g = norm_back(torch.matmul(g, b.mlp.fc1.weight), b.norm, z1, s1)
        return logits, F.relu((F.relu(g) * a).sum(-1))


def autograd_layercam(net: nn.Module, x: torch.Tensor, c: int) -> np.ndarray:
    """Reference: the LayerCAM of the paper's code (hooks and autograd), last layer only."""
    store = {}
    h = net.stages[-1].blocks[-1].conv_dw.register_forward_hook(lambda m, i, o: store.__setitem__("a", o))
    out = net(x)
    h.remove()
    a = store["a"]
    return F.relu((F.relu(torch.autograd.grad(out[0, c], a)[0]) * a).sum(1))[0].detach().numpy()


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
    wrap = WithLayerCAM(net, cfg["mean"], cfg["std"]).eval()

    img = torch.randint(0, 256, (1, 224, 224, 3), dtype=torch.uint8, generator=torch.Generator().manual_seed(1))
    x = (img.permute(0, 3, 1, 2).float() / 255 - torch.tensor(cfg["mean"]).view(1, 3, 1, 1)) / torch.tensor(cfg["std"]).view(1, 3, 1, 1)
    with torch.no_grad():
        ref = net(x)
    err_cam = 0.0
    for c in range(10):                                         # allow one class at a time: checks the map of every class
        only = F.one_hot(torch.tensor([c]), 10).float()
        with torch.no_grad():
            logits, cam = wrap(img, only)
        want = autograd_layercam(net, x, c)
        err_cam = max(err_cam, float(np.abs(cam.numpy()[0] - want).max() / max(want.max(), 1e-12)))
    err_logit = float((logits - ref).abs().max())
    print(f"logits: max difference {err_logit:.2e}; LayerCAM closed form vs autograd: relative difference {err_cam:.2e}")
    assert err_logit < 1e-3 and err_cam < 1e-3

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    path, allowed = out / FILE, torch.ones(1, 10)
    torch.onnx.export(wrap, (img, allowed), str(path), input_names=["image", "allowed"], output_names=["logits", "cam"],
                      opset_version=18, dynamo=True, external_data=False)
    size32 = path.stat().st_size
    model = onnx.load(str(path))
    feed = {"image": img.numpy(), "allowed": allowed.numpy()}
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
