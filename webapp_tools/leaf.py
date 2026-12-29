"""docs/js/leaf.js in Python: finds one plant on a plain surface and brings a small one closer. Same steps as in the training
code (src/beanpaper/appmodel2.py of https://github.com/mdnafijulislam/bean-paper)."""
from __future__ import annotations

import numpy as np
from PIL import Image
from scipy import ndimage as nd

FIND, SMALL_PLANT, FILL = 192, 0.6, 0.92


def _lab(a: np.ndarray) -> np.ndarray:
    a = a / 255.0
    a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    x = a @ m.T / np.array([0.9505, 1, 1.089])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def _otsu(v: np.ndarray) -> tuple[float, float]:
    h, e = np.histogram(v, 64)
    mid, w = (e[1:] + e[:-1]) / 2, np.cumsum(h)
    m, n, b, k = np.cumsum(h * mid), w[-1], np.zeros(64), (w > 0) & (w < w[-1])
    b[k] = (m[-1] * w[k] / n - m[k]) ** 2 / (w[k] * (n - w[k]))
    return float(e[b.argmax() + 1]), float(b.max() / max(v.var(), 1e-9))


def find_plant(im: Image.Image) -> np.ndarray | None:
    """Mask (short side 192) of the one plant on a plain surface, or None when that is doubtful."""
    k = FIND / min(im.size)
    x = _lab(np.asarray(im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.BOX), float))
    h, w = x.shape[:2]
    rim = np.concatenate([x[:8].reshape(-1, 3), x[-8:].reshape(-1, 3), x[:, :8].reshape(-1, 3), x[:, -8:].reshape(-1, 3)])
    mid = np.median(rim, 0)
    spread = np.median(np.abs(rim - mid), 0) * 1.5 + np.array([6, 2.5, 2.5])
    d = np.sqrt((((x - mid) / spread) ** 2 * np.array([0.5, 1, 1])).sum(-1))
    d = np.minimum(nd.gaussian_filter(d, 1, truncate=3, mode="nearest"), 12)
    limit, quality = _otsu(d.ravel())
    m = nd.binary_opening(d > limit, iterations=2)
    m = nd.binary_closing(np.pad(m, 6), iterations=4)[6:-6, 6:-6]
    lab, n = nd.label(m)
    if not n or quality < 0.6:
        return None
    y, xx = np.mgrid[:h, :w]
    near = np.exp(-4 * (((y + 0.5 - h / 2) / h) ** 2 + ((xx + 0.5 - w / 2) / w) ** 2))
    i = int(np.argmax(nd.sum(near, lab, range(1, n + 1))))
    size = nd.sum(m, lab, range(1, n + 1))
    o = lab == i + 1
    edge = np.concatenate([o[0], o[-1], o[:, 0], o[:, -1]]).mean()
    other = np.delete(size, i).max() if n > 1 else 0
    if not 0.005 * h * w <= size[i] <= 0.85 * h * w or edge > 0.35 or other > 0.5 * size[i]:
        return None
    return o


def _box(mask: np.ndarray, k: float) -> tuple[float, float, float, float]:
    ys, xs = np.where(mask)
    return xs.min() * k, ys.min() * k, (xs.max() + 1) * k, (ys.max() + 1) * k


def close_up(im: Image.Image, mask: np.ndarray | None) -> tuple[int, int, int, int] | None:
    """Square of the photo that the app uses when the plant is small, or None: the whole photo is used."""
    if mask is None:
        return None
    x0, y0, x1, y1 = _box(mask, min(im.size) / FIND)
    size = max(x1 - x0, y1 - y0)
    if size >= SMALL_PLANT * min(im.size) * 0.875:
        return None
    side = round(size / FILL * 8 / 7)
    x = int(min(max(0, (x0 + x1) / 2 - side / 2), im.width - side))
    y = int(min(max(0, (y0 + y1) / 2 - side / 2), im.height - side))
    return x, y, x + side, y + side
