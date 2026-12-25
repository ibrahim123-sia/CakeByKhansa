"""Builds the storefront's photo and video assets from Khansa's raw WhatsApp exports.

Usage:  python -I scripts/build-assets.py "<folder with the WhatsApp exports>"

Photos are addressed by their position in the sorted list of .jpeg files, so
the same export folder always produces the same output. Many exports are 2x2
collages; a crop of "tl"/"tr"/"bl"/"br" picks one quadrant of the collage.
"""

import glob
import json
import os
import subprocess
import sys

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "frontend", "public")

# slug -> (photo index, crop)
PRODUCT_PHOTOS = {
    "chocolate-fudge-celebration": (2, "full"),
    "chocolate-fudge-celebration-2": (0, "full"),
    "loaded-chocolate-overload": (47, "full"),
    "loaded-chocolate-overload-2": (14, "full"),
    "oreo-crunch": (19, "tl"),
    "oreo-crunch-2": (19, "tr"),
    "royal-dry-fruit": (55, "tl"),
    "royal-dry-fruit-2": (55, "tr"),
    "qubool-hai-nikkah": (4, "full"),
    "rosette-garden": (49, "tl"),
    "rosette-garden-2": (48, "tr"),
    "vintage-bow": (81, "full"),
    "pink-butterfly-garden": (94, "full"),
    "pink-butterfly-garden-2": (92, "tl"),
    "chocolate-butterfly-apology": (60, "full"),
    "chocolate-butterfly-apology-2": (61, "tr"),
    "galaxy-ombre": (29, "tl"),
    "galaxy-ombre-2": (29, "tr"),
    "mothers-day-bloom": (84, "full"),
    "mothers-day-bloom-2": (85, "tr"),
    "be-mine-bento": (89, "full"),
    "be-mine-bento-2": (88, "full"),
    "sabr-minimal-bento": (91, "full"),
    "sabr-minimal-bento-2": (93, "tr"),
    "years-with-you-bento": (33, "tl"),
    "years-with-you-bento-2": (33, "br"),
    "hbd-mom-bento": (65, "tl"),
    "hbd-mom-bento-2": (65, "br"),
    "lavender-butterfly-bento": (63, "full"),
    "lavender-butterfly-bento-2": (64, "tr"),
    "little-racer-theme": (23, "full"),
    "little-racer-theme-2": (20, "tr"),
    "web-hero-theme": (26, "full"),
    "web-hero-theme-2": (27, "tl"),
    "unicorn-dream-theme": (37, "full"),
    "unicorn-dream-theme-2": (35, "tl"),
    "mermaid-lagoon-theme": (38, "tl"),
    "mermaid-lagoon-theme-2": (38, "tr"),
    "fitness-freak-theme": (59, "full"),
    "fitness-freak-theme-2": (57, "tl"),
    "honey-bear-theme": (30, "tl"),
    "honey-bear-theme-2": (30, "tr"),
    "anime-hero-theme": (43, "full"),
    "anime-hero-theme-2": (42, "tr"),
    "photo-print-cake": (18, "full"),
    "engineer-theme": (32, "full"),
    "bride-to-be-gold": (86, "tl"),
    "bride-to-be-gold-2": (86, "br"),
    "bride-to-be-blush": (95, "tl"),
    "bride-to-be-blush-2": (95, "tr"),
    "mayun-dupatta-cake": (97, "tl"),
    "mayun-dupatta-cake-2": (54, "tl"),
    "first-tooth-cake": (40, "tl"),
    "first-tooth-cake-2": (40, "br"),
    "umrah-mubarak": (13, "full"),
    "itikaf-mubarak": (74, "tl"),
    "itikaf-mubarak-2": (76, "tl"),
    "nikkah-month-anniversary": (68, "tl"),
    "nikkah-month-anniversary-2": (68, "tr"),
    "half-year-anniversary": (80, "tl"),
    "corporate-sheet-cake": (52, "tl"),
    "corporate-sheet-cake-2": (51, "tl"),
    "eid-cupcakes": (5, "full"),
    "sorry-cupcakes": (44, "full"),
    "sorry-cupcakes-2": (45, "tr"),
    "congrats-cupcakes": (53, "tl"),
    "congrats-cupcakes-2": (53, "br"),
    "rose-swirl-cupcakes": (76, "tr"),
    "rose-swirl-cupcakes-2": (73, "tl"),
    "fudge-brownies": (17, "full"),
    "brownie-gift-box": (75, "full"),
    "brownie-gift-box-2": (77, "full"),
    "brownie-tray": (83, "full"),
    "eid-brownie-box": (6, "full"),
    "dessert-tubs": (56, "tr"),
    "dessert-tubs-2": (56, "bl"),
    "smash-heart-hamper": (41, "tl"),
    "surprise-hamper": (12, "full"),
    "eid-gift-box": (3, "full"),
    "itikaf-gift-box": (70, "full"),
    "rose-bouquet": (62, "bl"),
    "gajra-pair": (71, "full"),
}

# Gallery: every export, tagged for the gallery filter.
GALLERY_TAGS = {
    "birthday": [7, 8, 9, 10, 11, 14, 15, 16, 18, 19, 20, 22, 26, 27, 29, 30, 32, 35, 37, 38, 39, 42, 43, 46, 47, 50, 57, 59, 63, 64, 66, 81, 87, 92, 94, 96],
    "theme": [8, 9, 18, 20, 21, 22, 23, 24, 26, 27, 30, 31, 32, 35, 37, 38, 39, 40, 42, 43, 54, 57, 59, 66, 97],
    "love": [33, 34, 36, 58, 60, 61, 62, 68, 80, 82, 87, 88, 89, 90, 91, 93],
    "wedding": [4, 54, 68, 86, 95, 97],
    "festive": [3, 5, 6, 13, 51, 69, 70, 71, 74, 76, 79],
    "family": [0, 1, 2, 15, 16, 46, 48, 49, 65, 84, 85],
    "cupcakes": [28, 44, 45, 53, 73, 76, 78],
    "brownies": [17, 72, 75, 77, 78, 83],
    "desserts": [55, 56, 12, 41, 67, 25, 52],
}

# Short vertical clips for the "from the kitchen" reel.
REELS = [
    ("racer", "16.25.31 (1).mp4"),
    ("unicorn", "16.25.42.mp4"),
    ("mermaid", "16.25.44 (1).mp4"),
    ("hearts", "16.25.49 (1).mp4"),
    ("chocolate", "16.25.51 (1).mp4"),
    ("doll", "16.26.00 (1).mp4"),
    ("bride", "16.26.01 (1).mp4"),
]


def crop(im, mode):
    w, h = im.size
    inset = 0.012
    boxes = {
        "tl": (0, 0, 0.5, 0.5),
        "tr": (0.5, 0, 1, 0.5),
        "bl": (0, 0.5, 0.5, 1),
        "br": (0.5, 0.5, 1, 1),
    }
    if mode == "full":
        return im
    x0, y0, x1, y1 = boxes[mode]
    return im.crop((
        int((x0 + inset) * w), int((y0 + inset) * h),
        int((x1 - inset) * w), int((y1 - inset) * h),
    ))


def save_webp(im, path, max_side, quality=82):
    im = im.copy()
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6)
    return im.size


def grade(im):
    """Gentle lift for phone photos: a touch brighter, warmer and crisper."""
    im = ImageEnhance.Brightness(im).enhance(1.04)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(1.08)
    r, g, b = im.split()
    im = Image.merge("RGB", (r.point(lambda v: min(255, int(v * 1.025))), g, b.point(lambda v: int(v * 0.975))))
    return im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=3))


def build_hero(load):
    """Home hero: the vintage bow cake cropped to 4:5 without the floor, and the Be Mine bento."""
    out = os.path.join(PUBLIC, "images", "hero")
    os.makedirs(out, exist_ok=True)
    grade(load(81).crop((0, 300, 900, 1425))).save(os.path.join(out, "hero-cake.webp"), "WEBP", quality=86, method=6)
    side = grade(load(89).crop((40, 20, 679, 659)))
    side.thumbnail((420, 420), Image.LANCZOS)
    side.save(os.path.join(out, "hero-bento.webp"), "WEBP", quality=86, method=6)


def main(src):
    photos = sorted(glob.glob(os.path.join(src, "*.jpeg")))
    if len(photos) < 98:
        sys.exit(f"Expected the 98 WhatsApp photos, found {len(photos)}")

    def load(i):
        return ImageOps.exif_transpose(Image.open(photos[i])).convert("RGB")

    for slug, (index, mode) in PRODUCT_PHOTOS.items():
        save_webp(crop(load(index), mode), os.path.join(PUBLIC, "images", "cakes", f"{slug}.webp"), 1100)

    build_hero(load)

    tags_by_index = {}
    for tag, indexes in GALLERY_TAGS.items():
        for i in indexes:
            tags_by_index.setdefault(i, []).append(tag)

    gallery = []
    for i in range(len(photos)):
        size = save_webp(load(i), os.path.join(PUBLIC, "images", "gallery", f"g{i:02d}.webp"), 1000, 78)
        gallery.append({"src": f"/images/gallery/g{i:02d}.webp", "w": size[0], "h": size[1], "tags": tags_by_index.get(i, ["birthday"])})
    with open(os.path.join(ROOT, "frontend", "src", "data", "gallery.json"), "w") as fh:
        json.dump(gallery, fh, indent=1)

    reel_dir = os.path.join(PUBLIC, "reels")
    os.makedirs(reel_dir, exist_ok=True)
    for name, suffix in REELS:
        video = os.path.join(src, f"WhatsApp Video 2026-05-07 at {suffix}")
        out = os.path.join(reel_dir, f"{name}.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-t", "8", "-an", "-vf", "scale=360:-2,fps=24",
                        "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1.2", "-i", video, "-frames:v", "1", "-vf", "scale=360:-2",
                        os.path.join(reel_dir, f"{name}.jpg")], check=True)

    # Brand marks: favicon and app icons from the profile picture.
    logo = Image.open(os.path.join(src, "CakeByKhansa_ProfilePicture.png")).convert("RGBA")
    for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png"), (48, "favicon-48.png")]:
        logo.resize((size, size), Image.LANCZOS).save(os.path.join(PUBLIC, name))
    logo.resize((48, 48), Image.LANCZOS).save(os.path.join(PUBLIC, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    save_webp(logo.convert("RGB"), os.path.join(PUBLIC, "images", "brand", "logo-round.webp"), 600, 90)
    cover = Image.open(os.path.join(src, "CakeByKhansa_FB_Cover.png")).convert("RGB")
    cover.resize((1200, int(1200 * cover.height / cover.width)), Image.LANCZOS).save(os.path.join(PUBLIC, "og-image.jpg"), quality=86)

    print(f"{len(PRODUCT_PHOTOS)} product photos, {len(gallery)} gallery photos, {len(REELS)} reels")


if __name__ == "__main__":
    main(sys.argv[1])
