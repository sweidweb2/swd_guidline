import { describe, expect, it } from "vitest";

import { PROMPT_LIMITS } from "@/constants/prompts";
import { promptFormSchema } from "@/validations/prompt";

describe("promptFormSchema", () => {
  it("trims the title but keeps the prompt's whitespace", () => {
    const parsed = promptFormSchema.parse({
      title: "  Review ",
      prompt: "# Role\n\n  - indented\n",
    });
    expect(parsed.title).toBe("Review");
    expect(parsed.prompt).toBe("# Role\n\n  - indented\n");
  });

  it("rejects empty or too long values", () => {
    const ok = { title: "T", prompt: "P" };
    expect(promptFormSchema.safeParse({ ...ok, title: "   " }).success).toBe(
      false,
    );
    expect(promptFormSchema.safeParse({ ...ok, prompt: " \n " }).success).toBe(
      false,
    );
    expect(
      promptFormSchema.safeParse({
        ...ok,
        title: "x".repeat(PROMPT_LIMITS.titleMax + 1),
      }).success,
    ).toBe(false);
    expect(
      promptFormSchema.safeParse({
        ...ok,
        prompt: "x".repeat(PROMPT_LIMITS.promptMax + 1),
      }).success,
    ).toBe(false);
  });
});
