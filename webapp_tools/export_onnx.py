"""Export the trained MobileNetV3-L checkpoint to one ONNX file for the browser app.

    python webapp_tools/export_onnx.py best.pt docs/model

The checkpoint is ``runs/mobilenetv3_large/seed42/best.pt`` from the training notebook of
https://github.com/mdnafijulislam/bean-paper. The exported graph takes a 224 x 224 RGB image (uint8) and returns

    logits  (1, 10)        class scores
    cams    (1, 10, 7, 7)  LayerCAM of every class, before scaling to [0, 1]

LayerCAM needs the gradient of a class score with respect to the last 7 x 7 convolution output. After that layer the
network is only batch norm, hard-swish, average pooling, a 1 x 1 convolution, hard-swish and a linear layer, so the
gradient has a closed form. It is written into the graph, and the browser needs no automatic differentiation. The
script compares it with PyTorch autograd. Weights are stored as float16 and converted back to float32 when the app
loads the model, which halves the download.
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

TIMM_NAME = "mobilenetv3_large_100.ra_in1k"
RUNTIME, RUNTIME_VERSION = Path(__file__).resolve().parents[1] / "docs/vendor/ort-wasm-simd-threaded.wasm", "1.31.1"   # onnxruntime-web


def hswish_grad(x: torch.Tensor) -> torch.Tensor:
    return torch.where(x <= -3, torch.zeros_like(x), torch.where(x > 3, torch.ones_like(x), x / 3 + 0.5))


class WithLayerCAM(nn.Module):
    """uint8 NHWC image -> (logits, LayerCAM of all classes)."""

    def __init__(self, net: nn.Module, mean, std):
        super().__init__()
        self.stem = nn.Sequential(net.conv_stem, net.bn1, net.blocks[:-1])
        last = net.blocks[-1]
        assert len(last) == 1 and isinstance(last[0].conv, nn.Conv2d), "unexpected MobileNetV3 layout"
        self.conv, self.bn = last[0].conv, last[0].bn1
        self.fc = net.classifier
        assert isinstance(net.norm_head, nn.Identity), "closed form assumes no norm after conv_head"
        self.register_buffer("mean", torch.tensor(mean).view(1, 3, 1, 1) * 255)
        self.register_buffer("std", torch.tensor(std).view(1, 3, 1, 1) * 255)
        bn = self.bn
        self.register_buffer("bn_scale", (bn.weight / torch.sqrt(bn.running_var + bn.eps)).detach().view(1, -1, 1, 1))
        # 1 x 1 convolution after pooling = linear layer; written that way, the weights are stored once in the file
        self.head = nn.Linear(net.conv_head.in_channels, net.conv_head.out_channels)
        self.head.weight.data = net.conv_head.weight.detach()[:, :, 0, 0].clone()           # (1280, 960)
        self.head.bias.data = net.conv_head.bias.detach().clone()

    def forward(self, image: torch.Tensor):
        x = (image.permute(0, 3, 1, 2).float() - self.mean) / self.std
        a = self.conv(self.stem(x))                       # target layer: last convolution with a 7 x 7 output
        y = F.batch_norm(a, self.bn.running_mean, self.bn.running_var, self.bn.weight, self.bn.bias, False, 0.0, self.bn.eps)
        z = self.head(F.hardswish(y).mean((2, 3)))
        logits = self.fc(F.hardswish(z))
        # d logit_c / d a = J_ck * hswish'(y) * bn_scale / 49, with J = W_fc diag(hswish'(z)) W_head
        jac = torch.matmul(self.fc.weight * hswish_grad(z), self.head.weight)                # (10, 960)
        s = hswish_grad(y) * self.bn_scale / 49.0                                            # (1, 960, 7, 7)
        # LayerCAM = ReLU(sum_k ReLU(g_k) a_k); hswish' and J can both be negative, so split by sign
        pos = torch.matmul(F.relu(jac), (F.relu(s) * a).flatten(2)[0])
        neg = torch.matmul(F.relu(-jac), (F.relu(-s) * a).flatten(2)[0])
        cams = F.relu(pos + neg).view(1, -1, 7, 7)
        return logits, cams


def autograd_layercam(net: nn.Module, x: torch.Tensor) -> np.ndarray:
    """Reference: the LayerCAM of the paper's code (hooks and autograd), for every class."""
    store = {}
    for m in net.modules():
        if hasattr(m, "inplace"):
            m.inplace = False
    h = net.blocks[-1][0].conv.register_forward_hook(lambda m, i, o: store.__setitem__("a", o))
    out = net(x)
    h.remove()
    a = store["a"]
    cams = [F.relu((F.relu(torch.autograd.grad(out[0, c], a, retain_graph=True)[0]) * a).sum(1))[0].detach().numpy()
            for c in range(out.shape[1])]
    return np.stack(cams)


def to_float16_storage(model: onnx.ModelProto) -> onnx.ModelProto:
    """Store large float32 initializers as float16 plus a Cast (folded to float32 when the session is created)."""
    graph, casts = model.graph, []
    for init in list(graph.initializer):
        if init.data_type != TensorProto.FLOAT or np.prod(init.dims) < 30000:  # batch norm, depthwise and other small layers stay float32
            continue
        arr = numpy_helper.to_array(init)
        name = init.name
        graph.initializer.remove(init)
        graph.initializer.append(numpy_helper.from_array(arr.astype(np.float16), name + "_f16"))
        casts.append(helper.make_node("Cast", [name + "_f16"], [name], to=TensorProto.FLOAT, name="cast_" + name))
    nodes = casts + list(graph.node)
    del graph.node[:]
    graph.node.extend(nodes)
    onnx.checker.check_model(model)
    return model


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("checkpoint", help="best.pt, or 'random' to test the pipeline without the trained weights")
    ap.add_argument("out")
    args = ap.parse_args()
    net = timm.create_model(TIMM_NAME, pretrained=False, num_classes=10, drop_rate=0.3)
    if args.checkpoint == "random":
        torch.manual_seed(0)
        cfg, classes, digest = {"mean": (0.485, 0.456, 0.406), "std": (0.229, 0.224, 0.225)}, None, "random"
    else:
        ck = torch.load(args.checkpoint, map_location="cpu", weights_only=True)
        assert ck["timm_name"] == TIMM_NAME, ck["timm_name"]
        net.load_state_dict(ck["state_dict"])
        cfg, classes = ck["data_config"], list(ck["classes"])
        digest = hashlib.sha256(Path(args.checkpoint).read_bytes()).hexdigest()
    net.eval()
    wrap = WithLayerCAM(net, cfg["mean"], cfg["std"]).eval()

    img = torch.randint(0, 256, (1, 224, 224, 3), dtype=torch.uint8, generator=torch.Generator().manual_seed(1))
    x = (img.permute(0, 3, 1, 2).float() / 255 - torch.tensor(cfg["mean"]).view(1, 3, 1, 1)) / torch.tensor(cfg["std"]).view(1, 3, 1, 1)
    with torch.no_grad():
        logits, cams = wrap(img)
        ref = net(x)
    err_logit = float((logits - ref).abs().max())
    ref_cam = autograd_layercam(net, x)
    err_cam = float(np.abs(cams.numpy()[0] - ref_cam).max() / max(ref_cam.max(), 1e-12))
    print(f"logits: max difference {err_logit:.2e}; LayerCAM closed form vs autograd: relative difference {err_cam:.2e}")
    assert err_logit < 1e-3 and err_cam < 1e-3

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    path = out / "mobilenetv3_layercam.onnx"
    torch.onnx.export(wrap, (img,), str(path), input_names=["image"], output_names=["logits", "cams"], opset_version=18,
                      dynamo=True, external_data=False)
    size32 = path.stat().st_size
    model = onnx.load(str(path))
    sess32 = ort.InferenceSession(model.SerializeToString(), providers=["CPUExecutionProvider"])
    onnx.save(to_float16_storage(model), str(path))
    sess = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    a, b = sess32.run(None, {"image": img.numpy()}), sess.run(None, {"image": img.numpy()})
    print(f"float32 file {size32 / 1e6:.2f} MB, float16 file {path.stat().st_size / 1e6:.2f} MB, "
          f"logit difference ONNX-PyTorch {np.abs(a[0] - ref.numpy()).max():.2e}, float16-float32 {np.abs(a[0] - b[0]).max():.2e}")
    meta = {"model": TIMM_NAME, "checkpoint_sha256": digest, "classes": classes, "file": path.name,
            "bytes": path.stat().st_size, "float32_bytes": size32,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "runtime_version": RUNTIME_VERSION, "runtime_bytes": RUNTIME.stat().st_size}
    (out / "model.json").write_text(json.dumps(meta, indent=1) + "\n")


if __name__ == "__main__":
    main()
