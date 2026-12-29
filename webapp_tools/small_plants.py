"""Photos for testing the close-up step of the app (docs/js/leaf.js): our plants, made small, on dark cloth.

    python webapp_tools/small_plants.py manifest.csv OUT CLOTH_PHOTO [CLOTH_PHOTO ...] -- PHOTOS [PHOTOS ...]

Every validation and test photo of the dataset whose plant can be cut out from its light background is shrunk to 25 to 50% of the
square that the app looks at and pasted, off the centre, on cloth from the lower third of a CLOTH_PHOTO. The class is known,
so the photos show what a small plant on a dark surface does to the answer. They are made, not taken: real photos differ more.
Writes OUT/*.png and OUT/photos.csv (path, label, kind) for "check_app.py labelled".
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image, ImageOps
from scipy import ndimage as nd

N, SQUARE = 192, 672                  # size of the copy that the plant is searched on; the app's square in a photo of 768 px


def lab(rgb: np.ndarray) -> np.ndarray:
    a = rgb / 255.0
    a = np.where(a > 0.04045, ((a + 0.055) / 1.055) ** 2.4, a / 12.92)
    x = a @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T / np.array([0.9505, 1, 1.089])
    f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def otsu(v: np.ndarray) -> tuple[float, float]:
    h, e = np.histogram(v, 64)
    w, m, n = np.cumsum(h), np.cumsum(h * (e[1:] + e[:-1]) / 2), len(v)
    b, k = np.zeros(64), (w > 0) & (w < n)
    b[k] = (m[-1] * w[k] / n - m[k]) ** 2 / (w[k] * (n - w[k]))
    return e[b.argmax() + 1], b.max() / max(v.var(), 1e-9)


def plant(im: Image.Image):
    """Mask of the plant on a plain surface, or None. Same idea as docs/js/leaf.js, with stricter limits."""
    k = N / min(im.size)
    x = lab(np.asarray(im.resize((round(im.width * k), round(im.height * k)), Image.BOX), float))
    h, w = x.shape[:2]
    rim = np.concatenate([x[:8].reshape(-1, 3), x[-8:].reshape(-1, 3), x[:, :8].reshape(-1, 3), x[:, -8:].reshape(-1, 3)])
    mid = np.median(rim, 0)
    spread = np.median(np.abs(rim - mid), 0) * 1.5 + np.array([6, 2.5, 2.5])
    d = np.minimum(nd.gaussian_filter(np.sqrt((((x - mid) / spread) ** 2 * np.array([0.5, 1, 1])).sum(-1)), 1), 25)
    limit, quality = otsu(d.ravel())
    m = nd.binary_closing(np.pad(nd.binary_opening(d > limit, iterations=2), 6), iterations=4)[6:-6, 6:-6]
    areas, n = nd.label(m)
    if not n:
        return None
    y, x = np.mgrid[:h, :w]
    near = np.exp(-(((y - h / 2) / h) ** 2 + ((x - w / 2) / w) ** 2) * 4)
    o = nd.binary_fill_holes(areas == 1 + np.argmax(nd.sum(near, areas, range(1, n + 1))))
    edge = np.concatenate([o[0], o[-1], o[:, 0], o[:, -1]]).mean()
    return None if quality < 0.6 or not 0.02 <= o.mean() <= 0.85 or edge > 0.35 or (m & ~o).sum() > 0.5 * o.sum() else o


def small(path) -> Image.Image:
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    k = 768 / min(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def cloth(path) -> Image.Image:
    a = np.asarray(small(path))
    a = a[int(a.shape[0] * 0.64):]
    return Image.fromarray(np.concatenate([a, a[::-1]] * 2)[:768]).resize((768, 960), Image.BICUBIC)


def make(job) -> bool:
    path, seed, cloths, out = job
    r, im = np.random.default_rng(seed), small(path)
    o = plant(im)
    if o is None:
        return False
    k, (ys, xs) = im.width / o.shape[1], np.where(o)
    mask = Image.fromarray((nd.gaussian_filter(nd.binary_erosion(o).astype(float), 0.6) * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC)
    box = tuple(int(v * k) for v in (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    im, mask = im.crop(box), mask.crop(box)
    s = r.uniform(0.25, 0.5) * SQUARE / max(im.size)
    size = max(8, int(im.width * s)), max(8, int(im.height * s))
    bg = cloth(cloths[r.integers(len(cloths))])
    if r.random() < 0.5:
        bg = ImageOps.mirror(bg)
    at = int(384 - size[0] / 2 + r.uniform(-90, 90)), int(480 - size[1] / 2 + r.uniform(-90, 90))
    bg.paste(im.resize(size, Image.LANCZOS), at, mask.resize(size, Image.LANCZOS))
    bg.save(out)
    return True


def main():
    manifest, out, rest = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
    cloths, folders = rest[:rest.index("--")], rest[rest.index("--") + 1:]
    out.mkdir(parents=True, exist_ok=True)
    files = {f.stem: f for d in folders for f in Path(d).iterdir()}
    t = pd.read_csv(manifest)
    t = t[t["split"].isin(["val", "test"]) & t["image_id"].isin(files)].reset_index(drop=True)
    t["path"] = [str(out / f"small_{i}.png") for i in t["image_id"]]
    with ProcessPoolExecutor() as ex:
        done = list(ex.map(make, [(files[i], k, cloths, p) for k, (i, p) in enumerate(zip(t["image_id"], t["path"]))], chunksize=8))
    t = t[done].assign(kind="small plant on dark cloth, " + t["split"])
    t[["path", "label", "kind"]].to_csv(out / "photos.csv", index=False)
    print(len(t), "photos of", len(done))


if __name__ == "__main__":
    main()
