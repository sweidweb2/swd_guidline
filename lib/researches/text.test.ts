import { describe, expect, it } from "vitest";

import {
  autoTitle,
  highlightParts,
  makeSnippet,
  markdownToPlain,
  matchesTitleOrCategory,
  researchCategories,
} from "@/lib/researches/text";

describe("autoTitle", () => {
  it("takes the first words and adds an ellipsis when the text goes on", () => {
    expect(
      autoTitle(
        "How vector databases index embeddings for fast nearest search",
      ),
    ).toBe("How vector databases index embeddings for fast nearest…");
  });

  it("keeps a short text whole", () => {
    expect(autoTitle("  Edge caching   notes ")).toBe("Edge caching notes");
  });

  it("drops trailing punctuation before the ellipsis", () => {
    expect(
      autoTitle("One, two, three, four, five, six, seven, eight, nine"),
    ).toBe("One, two, three, four, five, six, seven, eight…");
  });

  it("never exceeds the title limit", () => {
    expect(autoTitle("x".repeat(400)).length).toBeLessThanOrEqual(150);
  });

  it("returns empty for empty text", () => {
    expect(autoTitle("   ")).toBe("");
  });
});

describe("markdownToPlain", () => {
  it("strips markdown syntax and keeps the words", () => {
    expect(
      markdownToPlain(
        "# Title\n\n- **bold** item\n> quote [link](https://x.y)",
      ),
    ).toBe("Title bold item quote link");
  });

  it("drops ==highlight== markers", () => {
    expect(markdownToPlain("a ==key point== b")).toBe("a key point b");
  });
});

describe("makeSnippet", () => {
  const text =
    "Caching at the edge reduces latency. The main idea of stale while revalidate is serving old content while fetching fresh content in the background.";

  it("centres on the match with ellipses on cut sides", () => {
    const s = makeSnippet(text, "stale while", 20);
    expect(s).toContain("stale while");
    expect(s.startsWith("…")).toBe(true);
    expect(s.endsWith("…")).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(makeSnippet(text, "CACHING", 20)).toContain("Caching");
  });

  it("falls back to the start when nothing matches", () => {
    expect(makeSnippet(text, "", 10).startsWith("Caching")).toBe(true);
  });
});

describe("highlightParts", () => {
  it("marks every case-insensitive hit", () => {
    expect(highlightParts("Edge and EDGE", "edge")).toEqual([
      { text: "Edge", match: true },
      { text: " and ", match: false },
      { text: "EDGE", match: true },
    ]);
  });

  it("treats regex characters literally", () => {
    expect(highlightParts("a.b (c)", "(c)")).toEqual([
      { text: "a.b ", match: false },
      { text: "(c)", match: true },
    ]);
  });

  it("returns the whole text for an empty query", () => {
    expect(highlightParts("abc", " ")).toEqual([{ text: "abc", match: false }]);
  });
});

describe("matchesTitleOrCategory", () => {
  it("matches title or category", () => {
    const r = { title: "Edge caching", category: "Performance" };
    expect(matchesTitleOrCategory(r, "cach")).toBe(true);
    expect(matchesTitleOrCategory(r, "perf")).toBe(true);
    expect(matchesTitleOrCategory(r, "latency")).toBe(false);
  });
});

describe("researchCategories", () => {
  it("dedupes case-insensitively and sorts", () => {
    expect(
      researchCategories([
        { category: "ai " },
        { category: "Design" },
        { category: "AI" },
        { category: "backend" },
      ]),
    ).toEqual(["ai", "backend", "Design"]);
  });
});
