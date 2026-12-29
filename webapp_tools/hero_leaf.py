"""The leaf on the first page of the web app: one healthy bottle gourd leaf of our dataset (Gourd_Healthy_Leaf), cut out
from its white paper and coloured from the dark green of the app to a pale leaf green. Decoration only.

    python webapp_tools/hero_leaf.py PHOTO        # writes docs/icons/leaf.webp; photo used: Gourd_Healthy_Leaf__904ac710678c
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as nd

GREENS = np.array([[4, 38, 29], [10, 74, 55], [40, 122, 84], [190, 226, 176]]) / 255


def main():
    im = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert("RGB")
    im.thumbnail((1500, 1500))
    a = np.asarray(im).astype(float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = nd.binary_closing(nd.binary_opening((g - b > 0.045) | (g - r > 0.09) | (a.max(2) < 0.45), iterations=2), iterations=6)
    parts, n = nd.label(m)
    m = nd.binary_erosion(nd.binary_fill_holes(parts == 1 + np.argmax(nd.sum(m, parts, range(1, n + 1)))), iterations=2)
    grey = a @ [0.3, 0.59, 0.11]
    even = nd.gaussian_filter(grey * m, 45) / (nd.gaussian_filter(m.astype(float), 45) + 1e-6)      # light without the veins
    tone = np.clip(0.36 + (even - even[m].mean()) * 0.7 + (grey - even) * 2.6, 0, 1)
    colour = np.stack([np.interp(tone, [0, 0.3, 0.6, 1], GREENS[:, k]) for k in range(3)] + [nd.gaussian_filter(m.astype(float), 1.0)], -1)
    y, x = np.where(m)
    leaf = Image.fromarray((colour * 255).astype("uint8"), "RGBA").crop((x.min() - 3, y.min() - 3, x.max() + 4, y.max() + 4))
    leaf.thumbnail((700, 700))
    out = Path(__file__).resolve().parents[1] / "docs" / "icons" / "leaf.webp"
    leaf.save(out, quality=62, method=6)
    print(leaf.size, out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
