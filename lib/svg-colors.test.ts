import { describe, expect, it } from "vitest";

import { extractSvgColors, recolorSvg, themeColorMap } from "@/lib/svg-colors";
import { findSvgProblem } from "@/lib/svg-safety";

const SVG =
  '<svg><rect fill="#FFFFFF" stroke="#dededa"/><text fill="#171717">a</text>' +
  '<circle fill="#e32526" stroke="#e32526"/><path style="stroke: #E32526"/>' +
  '<feDropShadow flood-color="#0f172a"/><rect fill="none" stroke="url(#g)"/>' +
  '<rect fill="white" stroke="rgb(227, 37, 38)"/><rect fill="#e3252680"/></svg>';

describe("extractSvgColors", () => {
  it("groups every notation by #rrggbb, most used first", () => {
    expect(extractSvgColors(SVG)).toEqual([
      { hex: "#e32526", count: 5 },
      { hex: "#ffffff", count: 2 },
      { hex: "#0f172a", count: 1 },
      { hex: "#171717", count: 1 },
      { hex: "#dededa", count: 1 },
    ]);
  });

  it("ignores none, url() and attributes like fill-opacity", () => {
    expect(
      extractSvgColors(
        '<svg><g fill-opacity="0.5" fill="none" stroke="url(#a)"/></svg>',
      ),
    ).toEqual([]);
  });
});

describe("recolorSvg", () => {
  it("swaps every use of a color and keeps alpha", () => {
    const out = recolorSvg(SVG, { "#e32526": "#843054" });
    expect(out).not.toMatch(/e32526|E32526|227, 37, 38/);
    expect(out).toContain('fill="#84305480"');
    expect(out).toContain("stroke: #843054");
    expect(extractSvgColors(out).find((c) => c.hex === "#843054")?.count).toBe(
      5,
    );
  });

  it("leaves the SVG unchanged with no changes and ignores invalid targets", () => {
    expect(recolorSvg(SVG, {})).toBe(SVG);
    expect(recolorSvg(SVG, { "#e32526": '"><script>' })).toBe(SVG);
  });

  it("keeps a safe SVG safe", () => {
    const svg = '<svg><rect fill="#e32526"/></svg>';
    expect(
      findSvgProblem(recolorSvg(svg, { "#e32526": "#161114" })),
    ).toBeNull();
  });
});

describe("themeColorMap", () => {
  it("maps neutrals by lightness and the main accent to the wine", () => {
    const map = themeColorMap(extractSvgColors(SVG));
    expect(map).toEqual({
      "#e32526": "#843054",
      "#171717": "#161114",
      "#dededa": "#e3e7fb",
    });
  });
});
