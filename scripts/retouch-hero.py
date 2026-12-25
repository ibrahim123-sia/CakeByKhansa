"""Retouches the home hero photo: keeps Khansa's real cake exactly where it is,
replaces the floor and tablecloth with a clean studio backdrop and adds a soft
shadow. Needs rembg (pip install "rembg[cpu]"); it downloads a ~170 MB model
on first run.

    python -I scripts/retouch-hero.py "<photo>" "<output folder>"

Then save studio-blush.png as frontend/public/images/hero/hero-cake.webp.
"""
import sys, os
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageEnhance
from scipy import ndimage
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
photo = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
W, H = photo.size

mask = remove(photo, session=new_session("isnet-general-use"), only_mask=True, post_process_mask=True)
m = np.array(mask) > 128

# Repair the model's mistakes: close bites in the white cake side, fill holes,
# keep only the main subject (drops stray specks).
raw = m
closed = ndimage.binary_fill_holes(ndimage.binary_closing(raw, structure=np.ones((3, 3)), iterations=18))
px = np.array(photo, np.float32)
luma = px @ np.array([0.299, 0.587, 0.114], np.float32)
sat = px.max(axis=2) - px.min(axis=2)
# Only take back pixels that look like frosting (bright); the grey floor
# showing between ribbon loops stays background.
frosting = (luma > 200) | ((luma > 150) & (sat > 45))
base = raw | (closed & frosting)
# Enclosed gaps: big ones are cake (the top surface inside the piping ring);
# small dark ones are floor seen through a ribbon loop.
holes = ndimage.binary_fill_holes(base) & ~base
hlab, hn = ndimage.label(holes)
m = base.copy()
for i in range(1, hn + 1):
    region = hlab == i
    if region.sum() > 4000 or luma[region].mean() > 195:
        m |= region
lab, n = ndimage.label(m)
if n > 1:
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    m = lab == (1 + int(np.argmax(sizes)))
alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))
Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(out, "mask.png"))

def backdrop(top, bottom, glow):
    y = np.linspace(0, 1, H)[:, None]
    base = (np.array(top)[None, None, :] * (1 - y[..., None]) + np.array(bottom)[None, None, :] * y[..., None])
    base = np.repeat(base, W, axis=1)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W * 0.52) / (W * 0.75)) ** 2 + ((yy - H * 0.48) / (H * 0.5)) ** 2)
    light = np.clip(1 - r, 0, 1)[..., None] * glow
    return Image.fromarray(np.clip(base + light * 255 * 0.12, 0, 255).astype(np.uint8))

def shadow(bg):
    sh = np.zeros((H, W), np.float32)
    shifted = np.roll(m, 14, axis=0).astype(np.float32)
    shifted[:14] = 0
    soft = ndimage.gaussian_filter(shifted, 28) * 0.30 + ndimage.gaussian_filter(np.roll(m, 5, axis=0).astype(np.float32), 7) * 0.22
    sh = np.clip(soft, 0, 0.45)[..., None]
    tint = np.array([90, 55, 50], np.float32)  # warm cocoa shadow, not grey
    arr = np.array(bg, np.float32)
    return Image.fromarray((arr * (1 - sh) + tint * sh).astype(np.uint8))

variants = {
    "cream": backdrop((252, 247, 241), (241, 225, 216), 1.0),
    "blush": backdrop((244, 224, 220), (233, 200, 198), 0.45),
}
for name, bg in variants.items():
    comp = Image.composite(photo, shadow(bg), alpha)
    comp = comp.crop((0, 300, 900, 1425))
    comp = ImageEnhance.Brightness(comp).enhance(1.03)
    comp = ImageEnhance.Contrast(comp).enhance(1.05)
    comp = ImageEnhance.Color(comp).enhance(1.06).filter(ImageFilter.UnsharpMask(radius=1.2, percent=55, threshold=3))
    comp.save(os.path.join(out, f"studio-{name}.png"))
    print(name, comp.size)
