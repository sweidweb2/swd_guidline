"""Replace cream/beige logo backgrounds with pure white across brand + app icons."""

from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WHITE = (255, 255, 255)

TARGETS = [
    ROOT / "public" / "brand" / "logo-source.jpg",
    ROOT / "public" / "brand" / "logo.png",
    ROOT / "public" / "brand" / "logo-192.png",
    ROOT / "public" / "brand" / "logo-circle.png",
    ROOT / "app" / "icon.png",
    ROOT / "app" / "apple-icon.png",
]


def is_cream(pixel: tuple[int, int, int, int]) -> bool:
    r, g, b, a = pixel
    if a < 8:
        return False
    if (r, g, b) == WHITE:
        return False
    lum = (r + g + b) / 3
    if lum < 215:
        return False
    if r < 230 or g < 220:
        return False
    if b > r + 5:
        return False
    if max(r, g, b) - min(r, g, b) > 55:
        return False
    return b <= 245


def is_traversable(pixel: tuple[int, int, int, int]) -> bool:
    r, g, b, a = pixel
    if a < 8:
        return True
    if (r, g, b) == WHITE:
        return True
    return is_cream(pixel)


def whiten_image(im: Image.Image) -> tuple[Image.Image, int]:
    im = im.convert("RGBA")
    pixels = im.load()
    assert pixels is not None
    w, h = im.size
    visited = [[False] * w for _ in range(h)]
    queue: deque[tuple[int, int]] = deque()

    def try_seed(x: int, y: int) -> None:
        if visited[y][x]:
            return
        if is_traversable(pixels[x, y]):
            visited[y][x] = True
            queue.append((x, y))

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    changed = 0
    while queue:
        x, y = queue.popleft()
        pix = pixels[x, y]
        if is_cream(pix):
            pixels[x, y] = (*WHITE, pix[3])
            changed += 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                if is_traversable(pixels[nx, ny]):
                    visited[ny][nx] = True
                    queue.append((nx, ny))

    return im, changed


def save_image(path: Path, im: Image.Image) -> None:
    if path.suffix.lower() in {".jpg", ".jpeg"}:
        im.convert("RGB").save(path, quality=95, optimize=True)
    else:
        im.save(path)


def main() -> None:
    source = ROOT / "public" / "brand" / "logo-source.jpg"
    if source.exists():
        src, n = whiten_image(Image.open(source))
        save_image(source, src)
        print(f"logo-source.jpg: whitened {n}")

        full = src.resize((512, 512), Image.Resampling.LANCZOS)
        full, n2 = whiten_image(full)
        save_image(ROOT / "public" / "brand" / "logo.png", full)
        print(f"logo.png: regenerated, whitened {n2}")

    for path in TARGETS:
        if not path.exists():
            print(f"skip missing {path.relative_to(ROOT)}")
            continue
        im, n = whiten_image(Image.open(path))
        save_image(path, im)
        sample = im.getpixel((im.size[0] // 2, max(1, im.size[1] // 20)))
        print(f"{path.relative_to(ROOT)}: whitened {n}, mid-top={sample}")

    icon48 = ROOT / "app" / "icon.png"
    favicon = ROOT / "app" / "favicon.ico"
    if icon48.exists():
        base = Image.open(icon48).convert("RGBA")
        sizes = [(16, 16), (32, 32), (48, 48)]
        images = [base.resize(size, Image.Resampling.LANCZOS) for size in sizes]
        images[0].save(
            favicon,
            format="ICO",
            sizes=sizes,
            append_images=images[1:],
        )
        print("app/favicon.ico: rebuilt from whitened icon.png")


if __name__ == "__main__":
    main()
