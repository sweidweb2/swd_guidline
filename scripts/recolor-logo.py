"""Recolor logo glyph to brand neon/dark/light palette. Keeps a purple archive."""

from __future__ import annotations

import colorsys
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "public" / "brand"
SRC = ROOT / "logo-glyph-v2.png"
LEGACY = ROOT / "logo-legacy-purple.png"
OUT = ROOT / "logo-glyph-v3.png"

# Brand tokens
NEON = (0, 255, 135)  # #00ff87
DARK = (18, 18, 18)  # #121212
LIGHT = (240, 243, 255)  # #f0f3ff


def is_cream(r: int, g: int, b: int) -> bool:
    lum = (r + g + b) / 3
    if lum < 200:
        return False
    if r < 210 or g < 195:
        return False
    if b > g - 5:
        return False
    return True


def is_purple_ish(r: int, g: int, b: int) -> bool:
    if is_cream(r, g, b):
        return False
    lum = (r + g + b) / 3
    if lum >= 245:
        return False
    # purple / violet / lilac
    if b >= 70 and r >= 30 and b >= g + 6:
        return True
    if r < 130 and g < 100 and b > g and b >= 40:
        return True
    return False


def map_cream(r: int, g: int, b: int) -> tuple[int, int, int]:
    """Warm cream → brand-light, keep slight shading."""
    lum = (r + g + b) / 765  # 0..1
    # shade brand-light toward white or soft neon tint by luminance
    t = max(0.0, min(1.0, (lum - 0.82) / 0.18))
    # darker cream → mix light with a touch of dark; brighter → toward white
    base = LIGHT
    if lum < 0.88:
        mix_dark = (0.88 - lum) / 0.15
        mix_dark = max(0.0, min(0.35, mix_dark))
        return tuple(
            int(round(base[i] * (1 - mix_dark) + DARK[i] * mix_dark)) for i in range(3)
        )
    # brighter pages → lift toward white
    lift = (lum - 0.88) / 0.12
    lift = max(0.0, min(1.0, lift))
    return tuple(int(round(base[i] * (1 - lift) + 255 * lift)) for i in range(3))


def map_purple(r: int, g: int, b: int) -> tuple[int, int, int]:
    """Shift purple hues into neon-green family, preserve value structure."""
    rf, gf, bf = r / 255.0, g / 255.0, b / 255.0
    h, s, v = colorsys.rgb_to_hsv(rf, gf, bf)

    # neon green hue (~0.42 in HSV for #00ff87)
    target_h = 0.423
    # punchier chroma on midtones; keep deep shadows darker
    if v < 0.25:
        # deep structure → near brand-dark with neon hint
        neon_amt = 0.08 + s * 0.12
        return tuple(
            int(round(DARK[i] * (1 - neon_amt) + NEON[i] * neon_amt)) for i in range(3)
        )

    # remap saturation toward neon
    new_s = min(1.0, max(s * 1.15, 0.55 if v > 0.35 else s))
    # lift mid values slightly so neon reads on dark UI
    new_v = min(1.0, v * 1.05 + 0.04)
    nr, ng, nb = colorsys.hsv_to_rgb(target_h, new_s, new_v)

    # for highlights (old light lilac), tint toward neon/light mix
    if v > 0.75 and s < 0.55:
        amt = (v - 0.75) / 0.25
        nr = nr * (1 - amt) + (NEON[0] / 255) * 0.55 * amt + (LIGHT[0] / 255) * 0.45 * amt
        ng = ng * (1 - amt) + (NEON[1] / 255) * 0.55 * amt + (LIGHT[1] / 255) * 0.45 * amt
        nb = nb * (1 - amt) + (NEON[2] / 255) * 0.55 * amt + (LIGHT[2] / 255) * 0.45 * amt

    return (
        int(round(max(0, min(255, nr * 255)))),
        int(round(max(0, min(255, ng * 255)))),
        int(round(max(0, min(255, nb * 255)))),
    )


def recolor(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    assert px is not None
    w, h = im.size
    purple_n = cream_n = other_n = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            if is_cream(r, g, b):
                nr, ng, nb = map_cream(r, g, b)
                px[x, y] = (nr, ng, nb, a)
                cream_n += 1
            elif is_purple_ish(r, g, b):
                nr, ng, nb = map_purple(r, g, b)
                px[x, y] = (nr, ng, nb, a)
                purple_n += 1
            else:
                # leftover mid neutrals → dark/neon soft shade by luminance
                lum = (r + g + b) / 765
                nr = int(round(DARK[0] * (1 - lum) + NEON[0] * lum * 0.35))
                ng = int(round(DARK[1] * (1 - lum) + NEON[1] * lum * 0.35))
                nb = int(round(DARK[2] * (1 - lum) + NEON[2] * lum * 0.35))
                px[x, y] = (nr, ng, nb, a)
                other_n += 1
    print(f"recolored purple={purple_n} cream={cream_n} other={other_n}")
    return im


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"missing {SRC.name}")

    if not LEGACY.exists():
        shutil.copy2(SRC, LEGACY)
        print(f"archived {LEGACY.name}")
    else:
        print(f"legacy already present: {LEGACY.name}")

    out = recolor(Image.open(SRC))
    out.save(OUT)
    # also refresh active cutout aliases used previously
    out.save(ROOT / "logo-glyph.png")
    out.save(ROOT / "logo-cutout.png")
    print(f"wrote {OUT.name}")


if __name__ == "__main__":
    main()
