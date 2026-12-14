import { describe, expect, it } from "vitest";

import { INSPIRATION_IMAGE_LIMITS } from "@/constants/inspiration-images";
import {
  checkDimensions,
  checkSourceImage,
  fitWithin,
  formatBytes,
  shouldKeepOriginal,
  suggestOrientation,
} from "@/lib/inspiration-images/image-math";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = new Uint8Array(
  [...("RIFF" + "\0\0\0\0" + "WEBP")].map((c) => c.charCodeAt(0)),
);

describe("fitWithin", () => {
  it("scales the longer side down to the max and keeps the ratio", () => {
    expect(fitWithin(6000, 4000)).toEqual({ width: 2560, height: 1707 });
    expect(fitWithin(3000, 5000)).toEqual({ width: 1536, height: 2560 });
  });

  it("never upscales small images", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("suggestOrientation", () => {
  it.each([
    [1920, 1080, "horizontal"],
    [1080, 1920, "vertical"],
    [1000, 1000, "square"],
    [1050, 1000, "square"],
    [1000, 1080, "square"],
  ] as const)("%i×%i → %s", (w, h, expected) => {
    expect(suggestOrientation(w, h)).toBe(expected);
  });
});

describe("checkSourceImage", () => {
  it("accepts real images of the allowed types", () => {
    expect(checkSourceImage({ size: 10, type: "image/jpeg" }, JPEG).ok).toBe(
      true,
    );
    expect(checkSourceImage({ size: 10, type: "image/png" }, PNG).ok).toBe(
      true,
    );
    expect(checkSourceImage({ size: 10, type: "image/webp" }, WEBP).ok).toBe(
      true,
    );
  });

  it("rejects empty, oversized, unsupported and disguised files", () => {
    expect(checkSourceImage({ size: 0, type: "image/jpeg" }, JPEG).ok).toBe(
      false,
    );
    expect(
      checkSourceImage(
        {
          size: INSPIRATION_IMAGE_LIMITS.sourceMaxBytes + 1,
          type: "image/jpeg",
        },
        JPEG,
      ).ok,
    ).toBe(false);
    expect(checkSourceImage({ size: 10, type: "image/svg+xml" }, JPEG).ok).toBe(
      false,
    );
    expect(checkSourceImage({ size: 10, type: "image/gif" }, JPEG).ok).toBe(
      false,
    );
    // A PNG renamed to .jpg
    expect(checkSourceImage({ size: 10, type: "image/jpeg" }, PNG).ok).toBe(
      false,
    );
  });
});

describe("checkDimensions", () => {
  it("needs the shorter side to be at least the minimum", () => {
    expect(checkDimensions(1200, 200).ok).toBe(true);
    expect(checkDimensions(1200, 199).ok).toBe(false);
  });
});

describe("shouldKeepOriginal", () => {
  const webp = { type: "image/webp", size: 400_000, width: 2000, height: 1500 };

  it("keeps a right-sized WebP that is no bigger than the re-encode", () => {
    expect(shouldKeepOriginal(webp, 500_000)).toBe(true);
  });

  it("re-encodes otherwise", () => {
    expect(shouldKeepOriginal(webp, 300_000)).toBe(false);
    expect(shouldKeepOriginal({ ...webp, type: "image/jpeg" }, 500_000)).toBe(
      false,
    );
    expect(shouldKeepOriginal({ ...webp, width: 4000 }, 500_000)).toBe(false);
    expect(
      shouldKeepOriginal({ ...webp, size: 6 * 1024 * 1024 }, 7 * 1024 * 1024),
    ).toBe(false);
  });
});

describe("formatBytes", () => {
  it("formats KB and MB", () => {
    expect(formatBytes(512)).toBe("1 KB");
    expect(formatBytes(640 * 1024)).toBe("640 KB");
    expect(formatBytes(2.4 * 1024 * 1024)).toBe("2.4 MB");
  });
});
