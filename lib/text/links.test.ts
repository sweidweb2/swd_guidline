import { describe, expect, it } from "vitest";

import { splitLinks } from "@/lib/text/links";

const hrefs = (text: string) =>
  splitLinks(text).flatMap((part) => part.href ?? []);

describe("splitLinks", () => {
  it("keeps the whole text, in order", () => {
    const text = "Read https://a.com/x, then\nhttp://b.org (good).";
    expect(
      splitLinks(text)
        .map((part) => part.text)
        .join(""),
    ).toBe(text);
    expect(hrefs(text)).toEqual(["https://a.com/x", "http://b.org"]);
  });

  it("handles brackets around and inside links", () => {
    expect(hrefs("(https://a.com/x).")).toEqual(["https://a.com/x"]);
    expect(hrefs("https://en.wikipedia.org/wiki/Closure_(math)")).toEqual([
      "https://en.wikipedia.org/wiki/Closure_(math)",
    ]);
  });

  it("only links http(s)", () => {
    expect(hrefs("javascript:alert(1) ftp://a.com https://")).toEqual([]);
    expect(splitLinks("")).toEqual([]);
  });
});
