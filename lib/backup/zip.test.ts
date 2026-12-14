import { describe, expect, it } from "vitest";

import { imagesReferencedBy, isSafeImagePath } from "@/lib/backup/images";
import { buildZip, crc32 } from "@/lib/backup/zip";

const at = new Date("2026-12-10T10:30:00");
const UUID = "0b6f2a8e-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

describe("crc32", () => {
  it("matches the standard check value", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
});

describe("buildZip", () => {
  it("writes a valid archive layout", async () => {
    const blob = buildZip(
      [
        { name: "a/one.txt", data: new TextEncoder().encode("hello") },
        { name: "b.bin", data: new Uint8Array([1, 2, 3]) },
      ],
      at,
    );
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const view = new DataView(bytes.buffer);
    // local header, then end-of-central-directory record
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const end = bytes.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    // central directory starts where the end record says it does
    const centralOffset = view.getUint32(end + 16, true);
    expect(view.getUint32(centralOffset, true)).toBe(0x02014b50);
    expect(view.getUint32(centralOffset + 16, true)).toBe(
      crc32(new TextEncoder().encode("hello")),
    );
  });

  it("builds an empty archive", async () => {
    const bytes = new Uint8Array(await buildZip([], at).arrayBuffer());
    expect(bytes.length).toBe(22);
  });
});

describe("image references", () => {
  it("collects distinct non-empty paths per bucket", () => {
    const images = imagesReferencedBy([
      {
        source: "public.projects",
        rows: [
          { image_path: `projects/${UUID}.jpg` },
          { image_path: `projects/${UUID}.jpg` },
          { image_path: null },
        ],
      },
      {
        source: "public.inspiration_images",
        rows: [{ image_path: `images/${UUID}.webp` }],
      },
      { source: "public.cvs", rows: [{ image_path: "ignored" }] },
    ]);
    expect(images).toEqual([
      { bucket: "project-images", path: `projects/${UUID}.jpg` },
      { bucket: "inspiration-images", path: `images/${UUID}.webp` },
    ]);
  });

  it("only accepts folder/uuid.ext paths", () => {
    expect(isSafeImagePath(`images/${UUID}.webp`)).toBe(true);
    expect(isSafeImagePath(`../images/${UUID}.webp`)).toBe(false);
    expect(isSafeImagePath("images/../../x.webp")).toBe(false);
  });
});
