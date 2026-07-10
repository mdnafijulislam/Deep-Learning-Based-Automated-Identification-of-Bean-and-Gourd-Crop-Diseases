from pathlib import Path
from PIL import Image, ImageDraw

BASE_DIR = Path(__file__).resolve().parent
ICON_DIR = BASE_DIR / "static" / "assets" / "icons"
ICON_DIR.mkdir(parents=True, exist_ok=True)

SIZES = [72, 96, 128, 144, 152, 180, 192, 384, 512]


def create_icon(size):
    img = Image.new("RGBA", (size, size), (7, 19, 13, 255))
    draw = ImageDraw.Draw(img)

    margin = int(size * 0.08)
    radius = int(size * 0.22)

    draw.rounded_rectangle(
        [margin, margin, size - margin, size - margin],
        radius=radius,
        fill=(20, 64, 42, 255),
        outline=(70, 224, 135, 255),
        width=max(2, size // 80)
    )

    circle_margin = int(size * 0.20)
    draw.ellipse(
        [circle_margin, circle_margin, size - circle_margin, size - circle_margin],
        fill=(70, 224, 135, 38),
        outline=(70, 224, 135, 150),
        width=max(2, size // 90)
    )

    # Main leaf
    leaf_box = [
        int(size * 0.30),
        int(size * 0.28),
        int(size * 0.70),
        int(size * 0.62)
    ]

    draw.ellipse(
        leaf_box,
        fill=(70, 224, 135, 255),
        outline=(210, 255, 225, 255),
        width=max(2, size // 100)
    )

    # Leaf cut overlay for shape
    draw.polygon(
        [
            (int(size * 0.52), int(size * 0.25)),
            (int(size * 0.76), int(size * 0.42)),
            (int(size * 0.50), int(size * 0.62))
        ],
        fill=(20, 64, 42, 255)
    )

    # Stem
    draw.line(
        [
            (int(size * 0.43), int(size * 0.58)),
            (int(size * 0.32), int(size * 0.74))
        ],
        fill=(181, 255, 204, 255),
        width=max(3, size // 34)
    )

    # Vein
    draw.line(
        [
            (int(size * 0.40), int(size * 0.48)),
            (int(size * 0.61), int(size * 0.36))
        ],
        fill=(7, 19, 13, 180),
        width=max(1, size // 85)
    )

    return img


for size in SIZES:
    icon = create_icon(size)
    icon.save(ICON_DIR / f"icon-{size}.png")

print("PWA icons created successfully in:", ICON_DIR)