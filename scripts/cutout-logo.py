"""Trace logo illustration → transparent PNG (glyph only, no card/rim/blob)."""

from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / "public" / "brand"
SRC_CANDIDATES = ["logo-mark.png", "logo.png", "logo-source.jpg"]
OUT_GLYPH = ROOT / "logo-glyph.png"
OUT_CUTOUT = ROOT / "logo-cutout.png"
PADDING = 6


def is_solid_purple(r: int, g: int, b: int) -> bool:
    """Briefcase / outlines / sparks — not soft whitish lilac mist."""
    lum = (r + g + b) / 3
    if lum >= 235:
        return False
    sat = max(r, g, b) - min(r, g, b)
    # deep / mid purple–violet with real chroma
    if b >= 80 and r >= 40 and b >= g + 12 and sat >= 35 and lum < 220:
        return True
    if r < 120 and g < 95 and b >= max(r, 35) and b > g + 5:
        return True
    # brighter purple panels on the briefcase
    if (
        90 <= lum < 210
        and b >= 120
        and r >= 70
        and (b - g) >= 20
        and (r - g) >= 8
        and sat >= 40
    ):
        return True
    return False


def is_yellow_cream(r: int, g: int, b: int) -> bool:
    """Book pages / cursor / clasp — yellow-cream, not pink card rim."""
    lum = (r + g + b) / 3
    if lum < 215 or min(r, g, b) >= 250:
        return False
    if r < 230 or g < 215:
        return False
    # yellow: g close to r, b clearly lower than both
    if g < r - 22:
        return False
    if b > g - 8:
        return False
    if b > r - 15:
        return False
    return True


def is_background(r: int, g: int, b: int, a: int) -> bool:
    if a < 8:
        return True
    if is_solid_purple(r, g, b) or is_yellow_cream(r, g, b):
        return False
    lum = (r + g + b) / 3
    sat = max(r, g, b) - min(r, g, b)
    # whites, greys, beige/pink rims, soft lilac mist
    if lum >= 125 and sat <= 70:
        return True
    if lum >= 200:
        return True
    # soft lavender blob (low-mid chroma, high blue-ish light)
    if lum >= 170 and b >= 180 and sat <= 55:
        return True
    return False


def flood_clear(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    assert px is not None
    w, h = im.size
    seen = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def seed(x: int, y: int) -> None:
        if seen[y][x]:
            return
        r, g, b, a = px[x, y]
        if is_background(r, g, b, a):
            seen[y][x] = True
            q.append((x, y))

    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)

    n = 0
    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        if a:
            px[x, y] = (0, 0, 0, 0)
            n += 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx]:
                rr, gg, bb, aa = px[nx, ny]
                if is_background(rr, gg, bb, aa):
                    seen[ny][nx] = True
                    q.append((nx, ny))
    print(f"flood-cleared={n}")
    return im


def keep_only_glyph(im: Image.Image) -> Image.Image:
    w, h = im.size
    px = im.load()
    assert px is not None

    purple = Image.new("L", (w, h), 0)
    pp = purple.load()
    assert pp is not None
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a > 8 and is_solid_purple(r, g, b):
                pp[x, y] = 255

    # cover cream accents sitting on/near purple shapes
    purple = purple.filter(ImageFilter.MaxFilter(11))
    purple = purple.filter(ImageFilter.MaxFilter(7))
    pp = purple.load()
    assert pp is not None

    kept = dropped = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 8:
                continue
            if is_solid_purple(r, g, b):
                kept += 1
                continue
            if is_yellow_cream(r, g, b) and pp[x, y] > 0:
                kept += 1
                continue
            px[x, y] = (0, 0, 0, 0)
            dropped += 1
    print(f"glyph kept≈{kept} dropped={dropped}")
    return im


def erode_stray_light(im: Image.Image, passes: int = 5) -> Image.Image:
    px = im.load()
    assert px is not None
    w, h = im.size
    removed = 0
    for _ in range(passes):
        doomed: list[tuple[int, int]] = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a < 8 or is_solid_purple(r, g, b):
                    continue
                lum = (r + g + b) / 3
                sat = max(r, g, b) - min(r, g, b)
                # only nibble non-purple light junk touching empty
                if is_yellow_cream(r, g, b):
                    # allow cream to stay unless it's a thin rim spike
                    neighbors_empty = 0
                    for nx, ny in (
                        (x + 1, y),
                        (x - 1, y),
                        (x, y + 1),
                        (x, y - 1),
                        (x + 1, y + 1),
                        (x - 1, y - 1),
                        (x + 1, y - 1),
                        (x - 1, y + 1),
                    ):
                        if not (0 <= nx < w and 0 <= ny < h) or px[nx, ny][3] < 8:
                            neighbors_empty += 1
                    if neighbors_empty >= 5:
                        doomed.append((x, y))
                    continue
                if lum < 150 and sat > 40:
                    continue
                touches_empty = False
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if not (0 <= nx < w and 0 <= ny < h) or px[nx, ny][3] < 8:
                        touches_empty = True
                        break
                if touches_empty:
                    doomed.append((x, y))
        if not doomed:
            break
        for x, y in doomed:
            px[x, y] = (0, 0, 0, 0)
            removed += 1
    print(f"eroded={removed}")
    return im


def crop_square(im: Image.Image) -> Image.Image:
    px = im.load()
    assert px is not None
    w, h = im.size
    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 16:
                min_x = min(min_x, x)
                min_y = min(min_y, y)
                max_x = max(max_x, x)
                max_y = max(max_y, y)
    if max_x < 0:
        raise RuntimeError("empty cutout")
    min_x = max(0, min_x - PADDING)
    min_y = max(0, min_y - PADDING)
    max_x = min(w - 1, max_x + PADDING)
    max_y = min(h - 1, max_y + PADDING)
    cropped = im.crop((min_x, min_y, max_x + 1, max_y + 1))
    side = max(cropped.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(
        cropped,
        ((side - cropped.size[0]) // 2, (side - cropped.size[1]) // 2),
        cropped,
    )
    return canvas


def main() -> None:
    src = next((ROOT / n for n in SRC_CANDIDATES if (ROOT / n).exists()), None)
    if src is None:
        raise SystemExit("no source logo")
    print(f"source={src.name}")
    im = Image.open(src).convert("RGBA")
    im = flood_clear(im)
    im = keep_only_glyph(im)
    im = erode_stray_light(im)
    canvas = crop_square(im)
    canvas.save(OUT_GLYPH)
    canvas.save(OUT_CUTOUT)
    print(f"wrote {OUT_GLYPH.name} size={canvas.size}")


if __name__ == "__main__":
    main()
