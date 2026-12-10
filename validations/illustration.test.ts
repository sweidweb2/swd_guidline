import { describe, expect, it } from "vitest";

import { ILLUSTRATION_LIMITS } from "@/constants/illustrations";
import { svgDataUrl } from "@/lib/svg";
import { illustrationSchema } from "@/validations/illustration";

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"></svg>';

describe("illustrationSchema", () => {
  it("accepts a name and SVG, trimming both", () => {
    const parsed = illustrationSchema.parse({
      name: "  Empty inbox ",
      svg: `\n${SVG}\n`,
    });
    expect(parsed).toEqual({ name: "Empty inbox", svg: SVG });
  });

  it("accepts an XML declaration before the svg root", () => {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n${SVG}`;
    expect(illustrationSchema.safeParse({ name: "Xml", svg }).success).toBe(
      true,
    );
  });

  it.each([
    ["empty", ""],
    ["not svg", "<div>hi</div>"],
    ["unclosed", '<svg viewBox="0 0 4 4">'],
    ["svg-ish tag", "<svgfoo></svg>"],
  ])("rejects %s markup", (_, svg) => {
    expect(illustrationSchema.safeParse({ name: "Name", svg }).success).toBe(
      false,
    );
  });

  it("enforces the name and size limits", () => {
    expect(illustrationSchema.safeParse({ name: "A", svg: SVG }).success).toBe(
      false,
    );
    const huge = `<svg>${"x".repeat(ILLUSTRATION_LIMITS.svgMax)}</svg>`;
    expect(
      illustrationSchema.safeParse({ name: "Big", svg: huge }).success,
    ).toBe(false);
  });
});

describe("svgDataUrl", () => {
  it("encodes markup into an image data URL", () => {
    const url = svgDataUrl('<svg a="#1"></svg>');
    expect(url.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(url.split(",")[1]!)).toBe('<svg a="#1"></svg>');
  });
});
