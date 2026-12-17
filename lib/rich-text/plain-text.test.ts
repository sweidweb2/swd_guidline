import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { richTextToPlain } = await import("@/lib/rich-text/plain-text");

describe("richTextToPlain", () => {
  it("keeps text, breaks blocks and decodes entities", () => {
    expect(
      richTextToPlain(
        '<p>Tom &amp; Jerry</p><ul><li>one</li><li><strong>two</strong></li></ul><p>a&nbsp;<span style="background-color:#ffe599">b</span></p>',
      ),
    ).toBe("Tom & Jerry\none\ntwo\na b");
  });

  it("drops scripts entirely", () => {
    expect(richTextToPlain("<p>ok</p><script>alert(1)</script>")).toBe("ok");
  });
});
