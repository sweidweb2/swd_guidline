import { describe, expect, it } from "vitest";

import type { MarkdownEdit } from "@/lib/markdown/edit";
import { toggleHighlight } from "@/lib/markdown/highlight";

/** Applies an edit and returns the new value with the selection marked [ ]. */
function apply(value: string, e: MarkdownEdit) {
  const next = value.slice(0, e.from) + e.insert + value.slice(e.to);
  return `${next.slice(0, e.selectFrom)}[${next.slice(e.selectFrom, e.selectTo)}]${next.slice(e.selectTo)}`;
}

/** Highlights the first occurrence of `selected` in `value`. */
function hl(value: string, selected: string) {
  const start = value.indexOf(selected);
  return apply(value, toggleHighlight(value, start, start + selected.length));
}

describe("toggleHighlight", () => {
  it("wraps a selection and keeps spaces outside", () => {
    expect(hl("a key b", "key")).toBe("a ==[key]== b");
    expect(hl("a key b", " key ")).toBe("a ==[key]== b");
  });

  it("removes a highlight when the selection or caret is inside it", () => {
    expect(hl("a ==key== b", "key")).toBe("a [key] b");
    expect(hl("a ==key== b", "==key==")).toBe("a [key] b");
    expect(hl("a ==long text== b", "text")).toBe("a [long text] b");
    expect(apply("a ==key== b", toggleHighlight("a ==key== b", 5, 5))).toBe(
      "a [key] b",
    );
  });

  it("inserts a placeholder with nothing selected", () => {
    expect(apply("ab", toggleHighlight("ab", 1, 1))).toBe("a==[text]==b");
  });

  it("highlights each paragraph on its own", () => {
    expect(hl("first para\n\nsecond para", "first para\n\nsecond para")).toBe(
      "==[first para==\n\n==second para]==",
    );
  });

  it("keeps list, task, heading and quote markers outside", () => {
    expect(hl("- one\n- two\n- three", "- one\n- two")).toBe(
      "- ==[one==\n- ==two]==\n- three",
    );
    expect(hl("1. first item", "1. first item")).toBe("1. ==[first item]==");
    expect(hl("- [ ] task one", "- [ ] task one")).toBe("- [ ] ==[task one]==");
    expect(hl("## Title here\ntext", "## Title here\ntext")).toBe(
      "## ==[Title here==\n==text]==",
    );
    expect(hl("> quote line", "> quote line")).toBe("> ==[quote line]==");
  });

  it("takes in bold, code and links it cuts into", () => {
    expect(hl("some **bold text** here", "text** here")).toBe(
      "some ==[**bold text** here]==",
    );
    expect(hl("see `code x` now", "x` now")).toBe("see ==[`code x` now]==");
    expect(hl("a [link text](http://x.y/z) b", "text](http")).toBe(
      "a ==[[link text](http://x.y/z)]== b",
    );
  });

  it("highlights inside bold when the selection is within it", () => {
    expect(hl("some **bold text** here", "bold")).toBe(
      "some **==[bold]== text** here",
    );
  });

  it("merges with highlights it overlaps", () => {
    expect(hl("==a== and b", "a== and b")).toBe("==[a and b]==");
    expect(hl("x ==ab== y ==cd== z", "x ==ab== y ==cd== z")).toBe(
      "==[x ab y cd z]==",
    );
  });

  it("highlights table cells one by one and skips the separator row", () => {
    const table = "| a | b |\n|---|---|\n| c | d |";
    expect(hl(table, table)).toBe(
      "| ==[a== | ==b== |\n|---|---|\n| ==c== | ==d]== |",
    );
  });

  it("leaves code blocks alone", () => {
    const v = "text\n```\ncode\n```\nmore";
    expect(hl(v, v)).toBe("==[text==\n```\ncode\n```\n==more]==");
    const only = "```\ncode\n```";
    expect(hl(only, "code")).toBe("```\n[code]\n```");
  });
});
