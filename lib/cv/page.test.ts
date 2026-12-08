import { describe, expect, it } from "vitest";

import { A4_PX, paginate, softBreakLongWords } from "@/lib/cv/page";

describe("A4 metrics", () => {
  it("matches the PDF margins", () => {
    expect(A4_PX.marginX).toBe(53);
    expect(A4_PX.marginY).toBe(59);
    expect(A4_PX.contentWidth).toBe(688);
    expect(A4_PX.contentHeight).toBe(1005);
  });
});

describe("paginate", () => {
  const b = (gap: number, keepWithNext = false) => ({ gap, keepWithNext });

  it("keeps everything on one page when it fits", () => {
    expect(paginate([b(0), b(10), b(10)], [100, 100, 100], 1000)).toEqual([
      [0, 1, 2],
    ]);
  });

  it("moves an overflowing block to the next page (gap dropped)", () => {
    expect(paginate([b(0), b(20), b(20)], [500, 400, 200], 1000)).toEqual([
      [0, 1],
      [2],
    ]);
  });

  it("never leaves a section title alone at the bottom", () => {
    // title (30) fits after 900, but its first paragraph (200) doesn't.
    expect(paginate([b(0), b(20, true), b(0)], [900, 30, 200], 1000)).toEqual([
      [0],
      [1, 2],
    ]);
  });

  it("gives a too-tall block its own page", () => {
    expect(paginate([b(0), b(10), b(10)], [100, 2000, 100], 1000)).toEqual([
      [0],
      [1],
      [2],
    ]);
  });
});

describe("softBreakLongWords", () => {
  it("adds zero-width spaces to long tokens only", () => {
    const out = softBreakLongWords(
      "short https://example.com/a/very/long/path/that/never/ends",
    );
    expect(out.startsWith("short ")).toBe(true);
    expect(out).toContain("​");
    expect(out.replace(/​/g, "")).toBe(
      "short https://example.com/a/very/long/path/that/never/ends",
    );
  });
});
