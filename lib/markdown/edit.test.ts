import { describe, expect, it } from "vitest";

import {
  clearInlineFormatting,
  insertCode,
  insertLink,
  prefixLines,
  wrapSelection,
  type MarkdownEdit,
} from "@/lib/markdown/edit";

/** Applies an edit and returns the new value with the selection marked [ ]. */
function apply(value: string, e: MarkdownEdit) {
  const next = value.slice(0, e.from) + e.insert + value.slice(e.to);
  return `${next.slice(0, e.selectFrom)}[${next.slice(e.selectFrom, e.selectTo)}]${next.slice(e.selectTo)}`;
}

describe("wrapSelection", () => {
  it("wraps and keeps the word selected", () => {
    expect(apply("a key b", wrapSelection("a key b", 2, 5, "=="))).toBe(
      "a ==[key]== b",
    );
  });

  it("keeps spaces outside the markers", () => {
    expect(apply("a key b", wrapSelection("a key b", 1, 6, "**"))).toBe(
      "a **[key]** b",
    );
  });

  it("unwraps when the markers are just outside or inside", () => {
    expect(apply("a ==key== b", wrapSelection("a ==key== b", 4, 7, "=="))).toBe(
      "a [key] b",
    );
    expect(apply("a ==key== b", wrapSelection("a ==key== b", 2, 9, "=="))).toBe(
      "a [key] b",
    );
  });

  it("inserts a placeholder with nothing selected", () => {
    expect(apply("ab", wrapSelection("ab", 1, 1, "*", "*", "text"))).toBe(
      "a*[text]*b",
    );
  });
});

describe("prefixLines", () => {
  const v = "one\ntwo\nthree";

  it("prefixes every selected line and toggles back", () => {
    const on = prefixLines(v, 0, 7, "- ");
    expect(apply(v, on)).toBe("[- one\n- two]\nthree");
    const added = "- one\n- two\nthree";
    expect(apply(added, prefixLines(added, 0, 11, "- "))).toBe(
      "[one\ntwo]\nthree",
    );
  });

  it("numbers lines", () => {
    expect(apply(v, prefixLines(v, 0, v.length, "1. ", true))).toBe(
      "[1. one\n2. two\n3. three]",
    );
  });

  it("works on the caret's line and replaces heading levels", () => {
    expect(apply(v, prefixLines(v, 5, 5, "## "))).toBe("one\n[## two]\nthree");
    const h = "# Title";
    expect(apply(h, prefixLines(h, 2, 2, "## "))).toBe("[## Title]");
  });
});

describe("insertLink / insertCode", () => {
  it("builds a link with the url selected", () => {
    expect(apply("see docs", insertLink("see docs", 4, 8))).toBe(
      "see [docs]([url])".replace("[docs]", "[docs]"),
    );
  });

  it("uses inline code for one line and a fence for several", () => {
    expect(apply("run npm i", insertCode("run npm i", 4, 9))).toBe(
      "run `[npm i]`",
    );
    const multi = "a\nb";
    expect(apply(multi, insertCode(multi, 0, 3))).toBe("```\n[a\nb]\n```\n");
  });
});

describe("clearInlineFormatting", () => {
  it("strips inline markers, including ones just outside the selection", () => {
    const v = "a ==**key** *point*== b";
    expect(apply(v, clearInlineFormatting(v, 4, 19))).toBe("a [key point] b");
  });

  it("keeps list markers", () => {
    const v = "- **one**";
    expect(apply(v, clearInlineFormatting(v, 0, v.length))).toBe("[- one]");
  });
});
