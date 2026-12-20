import { describe, expect, it } from "vitest";

import { promptSnippet } from "@/lib/prompts/snippet";

describe("promptSnippet", () => {
  it("takes the first meaningful line without markdown symbols", () => {
    expect(promptSnippet("```\n---\n## **Write** a [story](http://x)")).toBe(
      "Write a story",
    );
    expect(promptSnippet("\n\n- first item\n- second")).toBe("first item");
  });

  it("is empty for empty text", () => {
    expect(promptSnippet("")).toBe("");
  });

  it("cuts long lines", () => {
    expect(promptSnippet("a".repeat(20), 5)).toBe("aaaaa…");
  });
});
