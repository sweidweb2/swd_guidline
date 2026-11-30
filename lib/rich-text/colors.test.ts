import { describe, expect, it } from "vitest";

import { TEXT_COLOR_ROWS, toPaletteHex } from "@/lib/rich-text/colors";

describe("text color palette", () => {
  it("is the 10 × 8 Google Docs grid with unique colors", () => {
    expect(TEXT_COLOR_ROWS).toHaveLength(8);
    for (const row of TEXT_COLOR_ROWS) expect(row).toHaveLength(10);
    const all = TEXT_COLOR_ROWS.flat().map((c) => c.hex);
    expect(new Set(all).size).toBe(80);
  });

  it("normalizes hex and rgb forms", () => {
    expect(toPaletteHex("#FFF")).toBe("#ffffff");
    expect(toPaletteHex("rgb(0, 0, 0)")).toBe("#000000");
    expect(toPaletteHex("#4A86E8")).toBe("#4a86e8");
    expect(toPaletteHex("#123456")).toBeNull();
    expect(toPaletteHex("rgb(300, 0, 0)")).toBeNull();
    expect(toPaletteHex("red")).toBeNull();
  });
});
