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

from PIL import Image, ImageOps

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
# Exports that repeat another photo (same shot exported twice, or a crop of
# its neighbour); they are left out so the gallery doesn't show doubles.
GALLERY_SKIP = {1, 21, 24, 31, 36, 66, 71, 82}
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

# Cake videos: (name, source suffix, title, menu item it belongs to, shown in the gallery).
# Clips with TikTok watermarks, "ORDER NOW" overlays or captions were left out,
# and only the best clip of each cake is kept.
VIDEOS = [
    ("little-racer", "16.25.31 (2).mp4", "Little racer theme", "little-racer-theme", True),
    ("unicorn", "16.25.42.mp4", "Sleepy unicorn", "unicorn-dream-theme", True),
    ("mermaid", "16.25.44 (2).mp4", "Mermaid lagoon", "mermaid-lagoon-theme", True),
    ("princess-doll", "16.26.00 (1).mp4", "Princess doll cake", None, True),
    ("bride-to-be", "16.26.01 (1).mp4", "Bride to be", "bride-to-be-gold", True),
    ("qubool-hai", "16.25.24.mp4", "Qubool Hai nikkah cake", "qubool-hai-nikkah", True),
    ("mayun-dupatta", "16.25.48 (2).mp4", "Mayun dupatta cake", "mayun-dupatta-cake", True),
    ("mehndi-dress", "16.25.58 (1).mp4", "Mehndi dress cake", None, True),
    ("umrah-mubarak", "16.25.27.mp4", "Umrah Mubarak", "umrah-mubarak", True),
    ("chocolate-overload", "16.25.51 (1).mp4", "Chocolate overload", "loaded-chocolate-overload", True),
    ("im-sorry", "16.25.56.mp4", "I'm sorry butterflies", "chocolate-butterfly-apology", True),
    ("lavender-butterfly", "16.26.00.mp4", "Lavender butterflies", "lavender-butterfly-bento", True),
    ("be-mine", "16.25.50.mp4", "Be Mine bento", "be-mine-bento", True),
    ("honey-bear", "16.25.39 (1).mp4", "Honey bear first birthday", "honey-bear-theme", True),
    ("smash-heart", "16.25.47.mp4", "Chocolate smash heart", "smash-heart-hamper", True),
    ("brownie-box", "16.25.33 (1).mp4", "Fudgy brownie box", "brownie-gift-box", True),
    ("web-hero", "16.25.36 (1).mp4", "Web hero cake", "web-hero-theme", False),
    ("fitness", "16.26.01.mp4", "Fitness freak cake", "fitness-freak-theme", False),
    ("hbd-mom", "16.26.02.mp4", "HBD Mom hearts", "hbd-mom-bento", False),
    ("years-with-you", "16.25.40.mp4", "3 years with you", "years-with-you-bento", False),
    ("galaxy", "16.25.38 (2).mp4", "Galaxy ombre", "galaxy-ombre", False),
    ("oreo", "16.25.33.mp4", "Oreo crunch", "oreo-crunch", False),
    ("engineer", "16.25.26 (1).mp4", "Power engineer cake", "engineer-theme", False),
]


def build_videos(src):
    out = os.path.join(PUBLIC, "videos")
    os.makedirs(out, exist_ok=True)
    data = []
    for name, suffix, title, slug, gallery in VIDEOS:
        video = os.path.join(src, f"WhatsApp Video 2026-05-07 at {suffix}")
        duration = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], capture_output=True, text=True, check=True).stdout)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-t", "12", "-an", "-vf", "scale=480:-2,fps=24",
                        "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                        os.path.join(out, f"{name}.mp4")], check=True)
        frame = os.path.join(out, f"{name}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{min(duration * 0.35, 3):.2f}", "-i", video, "-frames:v", "1", "-vf", "scale=480:-2", frame], check=True)
        Image.open(frame).save(os.path.join(out, f"{name}.webp"), "WEBP", quality=78, method=6)
        os.remove(frame)
        data.append({"name": name, "title": title, "slug": slug, "gallery": gallery, "seconds": round(min(duration, 12))})
    with open(os.path.join(ROOT, "frontend", "src", "data", "videos.json"), "w") as fh:
        json.dump(data, fh, indent=1)
    return data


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


def build_share_images():
    """1200x630 JPEG link previews (WhatsApp, Facebook) from each cake's main photo."""
    out = os.path.join(PUBLIC, "images", "og")
    os.makedirs(out, exist_ok=True)
    for slug, _ in PRODUCT_PHOTOS.items():
        if slug[-2:-1] == "-" and slug[-1].isdigit():
            continue
        im = Image.open(os.path.join(PUBLIC, "images", "cakes", f"{slug}.webp")).convert("RGB")
        im = ImageOps.fit(im, (1200, 630), Image.LANCZOS, centering=(0.5, 0.42))
        im.save(os.path.join(out, f"{slug}.jpg"), quality=82, optimize=True, progressive=True)


def main(src):
    photos = sorted(glob.glob(os.path.join(src, "*.jpeg")))
    if len(photos) < 98:
        sys.exit(f"Expected the 98 WhatsApp photos, found {len(photos)}")

    def load(i):
        return ImageOps.exif_transpose(Image.open(photos[i])).convert("RGB")

    for slug, (index, mode) in PRODUCT_PHOTOS.items():
        save_webp(crop(load(index), mode), os.path.join(PUBLIC, "images", "cakes", f"{slug}.webp"), 1100)

    tags_by_index = {}
    for tag, indexes in GALLERY_TAGS.items():
        for i in indexes:
            tags_by_index.setdefault(i, []).append(tag)

    gallery = []
    for i in range(len(photos)):
        if i in GALLERY_SKIP:
            continue
        size = save_webp(load(i), os.path.join(PUBLIC, "images", "gallery", f"g{i:02d}.webp"), 1000, 78)
        gallery.append({"src": f"/images/gallery/g{i:02d}.webp", "w": size[0], "h": size[1], "tags": tags_by_index.get(i, ["birthday"])})
    with open(os.path.join(ROOT, "frontend", "src", "data", "gallery.json"), "w") as fh:
        json.dump(gallery, fh, indent=1)

    build_share_images()
    videos = build_videos(src)

    # Brand marks: favicon and app icons from the profile picture.
    logo = Image.open(os.path.join(src, "CakeByKhansa_ProfilePicture.png")).convert("RGBA")
    for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png"), (48, "favicon-48.png")]:
        logo.resize((size, size), Image.LANCZOS).save(os.path.join(PUBLIC, name))
    logo.resize((48, 48), Image.LANCZOS).save(os.path.join(PUBLIC, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    save_webp(logo.convert("RGB"), os.path.join(PUBLIC, "images", "brand", "logo-round.webp"), 600, 90)
    # Default link preview: the Facebook cover filled to 1200x630 (its logo sits in the middle).
    cover = Image.open(os.path.join(src, "CakeByKhansa_FB_Cover.png")).convert("RGB")
    share = ImageOps.fit(cover, (1200, 630), Image.LANCZOS, centering=(0.5, 0.5))
    share.save(os.path.join(PUBLIC, "og-image.jpg"), quality=86, optimize=True, progressive=True)

    print(f"{len(PRODUCT_PHOTOS)} product photos, {len(gallery)} gallery photos, {len(videos)} videos")


if __name__ == "__main__":
    if "--share-only" in sys.argv:
        build_share_images()
    elif "--videos-only" in sys.argv:
        print(len(build_videos(sys.argv[1])), "videos")
    else:
        main(sys.argv[1])
