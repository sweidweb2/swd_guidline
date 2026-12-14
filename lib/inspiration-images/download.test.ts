import { describe, expect, it } from "vitest";

import {
  inspirationImageDownloadUrl,
  inspirationImageFileName,
} from "@/lib/inspiration-images/download";

const IMAGE = {
  id: "1a2b3c4d-0000-4000-8000-000000000000",
  category: "Hero / Landing",
  imagePath: "images/1a2b3c4d-0000-4000-8000-000000000000.webp",
  imageUrl:
    "https://x.supabase.co/storage/v1/object/public/inspiration-images/images/1a2b3c4d-0000-4000-8000-000000000000.webp",
};

describe("inspirationImageFileName", () => {
  it("slugs the category and keeps the stored extension", () => {
    expect(inspirationImageFileName(IMAGE)).toBe("hero-landing-1a2b3c4d.webp");
    expect(
      inspirationImageFileName({ ...IMAGE, imagePath: "images/x.jpg" }),
    ).toBe("hero-landing-1a2b3c4d.jpg");
  });

  it("falls back to 'image' when the category has no latin characters", () => {
    expect(inspirationImageFileName({ ...IMAGE, category: "تصميم" })).toBe(
      "image-1a2b3c4d.webp",
    );
  });
});

describe("inspirationImageDownloadUrl", () => {
  it("adds the download query parameter to the public URL", () => {
    const url = new URL(inspirationImageDownloadUrl(IMAGE));
    expect(url.origin + url.pathname).toBe(IMAGE.imageUrl);
    expect(url.searchParams.get("download")).toBe("hero-landing-1a2b3c4d.webp");
  });
});
