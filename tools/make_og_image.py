"""Fabrique img/og-demoscene.png (1200 x 630), l'image d'aperçu des partages.
Plasma calculé en gros pixels + titre. Police : celle intégrée à Pillow (libre, sans accents : accroche en anglais).
Usage : python tools/make_og_image.py
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H, PX = 1200, 630, 10  # un « pixel » de démo = 10 x 10 pixels réels


def plasma(w, h, t=1.3):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            v = (math.sin(x / 9 + t) + math.sin(y / 6 - t * 0.7)
                 + math.sin((x + y) / 11 + t * 0.5) + math.sin(math.hypot(x, y) / 7 - t))
            r = 128 + 127 * math.sin(v * math.pi)
            g = 128 + 127 * math.sin(v * math.pi + 2.1)
            b = 128 + 127 * math.sin(v * math.pi + 4.2)
            px[x, y] = (int(r * .45), int(g * .45), int(b * .45))  # assombri pour lire le texte
    return img


def main():
    img = plasma(W // PX, H // PX).resize((W, H), Image.NEAREST)
    d = ImageDraw.Draw(img)
    d.rectangle([60, 170, W - 60, 470], fill=(0, 0, 0))
    title = ImageFont.load_default(size=110)
    sub = ImageFont.load_default(size=40)
    for dx, col in ((-4, (255, 0, 64)), (4, (42, 159, 214)), (0, (255, 255, 255))):
        d.text((W // 2 + dx, 290), "NEXT EFFECT", font=title, fill=col, anchor="mm")
    d.text((W // 2, 395), "The demoscene, effect after effect", font=sub, fill=(0, 255, 0), anchor="mm")
    out = ROOT / "img" / "og-demoscene.png"
    out.parent.mkdir(exist_ok=True)
    img.save(out, optimize=True)
    print(out, out.stat().st_size // 1024, "Ko")


if __name__ == "__main__":
    main()
