import { describe, expect, it } from "vitest";

import { splitBody } from "@/lib/cv/blocks";

describe("splitBody", () => {
  it("splits paragraphs and list items, keeping ol numbering", () => {
    expect(
      splitBody(
        '<p>a</p><ul><li><p>b</p></li><li><p>c</p></li></ul><ol start="3"><li>d</li><li>e</li></ol>',
      ),
    ).toEqual([
      "<p>a</p>",
      "<ul><li><p>b</p></li></ul>",
      "<ul><li><p>c</p></li></ul>",
      '<ol start="3"><li>d</li></ol>',
      '<ol start="4"><li>e</li></ol>',
    ]);
  });
});
