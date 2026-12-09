import { describe, expect, it } from "vitest";

import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { maxTableColumns, tablesFit } from "@/lib/rich-text/tables";

const row = (n: number, tag = "td") =>
  `<tr>${Array.from({ length: n }, () => `<${tag}><p>x</p></${tag}>`).join("")}</tr>`;

describe("maxTableColumns", () => {
  it("is 0 without tables", () => {
    expect(maxTableColumns("<p>Hello</p>")).toBe(0);
  });

  it("counts the widest row, including colspan", () => {
    const html = `<table><tbody>${row(2, "th")}${row(3)}</tbody></table>`;
    expect(maxTableColumns(html)).toBe(3);
    expect(
      maxTableColumns(
        '<table><tbody><tr><td colspan="3"><p>a</p></td><td><p>b</p></td></tr></tbody></table>',
      ),
    ).toBe(4);
  });

  it("allows up to 4 columns", () => {
    expect(tablesFit(`<table><tbody>${row(4)}</tbody></table>`)).toBe(true);
    expect(tablesFit(`<table><tbody>${row(5)}</tbody></table>`)).toBe(false);
  });
});

describe("sanitizeRichText tables", () => {
  it("keeps the editor's table markup and drops styles", () => {
    const html =
      '<table style="min-width: 75px"><colgroup><col style="min-width: 25px"></colgroup><tbody><tr><th colspan="1" rowspan="1"><p><strong>Plan</strong></p></th><td colspan="2" rowspan="1" colwidth="120"><p>$500</p></td></tr></tbody></table>';
    expect(sanitizeRichText(html)).toBe(
      '<table><colgroup><col /></colgroup><tbody><tr><th><p><strong>Plan</strong></p></th><td colspan="2"><p>$500</p></td></tr></tbody></table>',
    );
  });

  it("drops bad spans and event handlers on cells", () => {
    expect(
      sanitizeRichText(
        '<table><tbody><tr><td colspan="99" onclick="alert(1)"><p>x</p></td></tr></tbody></table>',
      ),
    ).toBe("<table><tbody><tr><td><p>x</p></td></tr></tbody></table>");
  });
});
