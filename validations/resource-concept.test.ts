import { describe, expect, it } from "vitest";

import { RESOURCE_CONCEPT_LIMITS } from "@/constants/resource-concepts";
import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";
import {
  resourceConceptFormSchema,
  resourceConceptSchema,
} from "@/validations/resource-concept";

const ok = {
  category: "Backend",
  name: "Idempotency",
  explanation: "Same request, same result.",
  resources: "",
};

describe("resourceConceptSchema", () => {
  it("requires everything except resources", () => {
    const parse = (v: object) =>
      resourceConceptSchema.safeParse({ ...ok, ...v }).success;
    expect(parse({})).toBe(true);
    expect(parse({ category: "" })).toBe(false);
    expect(parse({ name: "  " })).toBe(false);
    expect(parse({ explanation: " \n " })).toBe(false);
  });

  it("keeps line breaks in the text but not in the name", () => {
    const parsed = resourceConceptSchema.parse({
      ...ok,
      name: " Rate\nlimiting ",
      explanation: "one\ntwo",
    });
    expect(parsed.name).toBe("Rate limiting");
    expect(parsed.explanation).toBe("one\ntwo");
  });

  it("enforces the length limits", () => {
    const { nameMax, explanationMax, resourcesMax } = RESOURCE_CONCEPT_LIMITS;
    for (const [key, max] of [
      ["name", nameMax],
      ["explanation", explanationMax],
      ["resources", resourcesMax],
    ] as const) {
      const parse = (length: number) =>
        resourceConceptSchema.safeParse({ ...ok, [key]: "a".repeat(length) })
          .success;
      expect(parse(max)).toBe(true);
      expect(parse(max + 1)).toBe(false);
    }
  });
});

describe("resourceConceptFormSchema", () => {
  it("requires a name for a new category", () => {
    const parse = (customCategory: string) =>
      resourceConceptFormSchema.safeParse({
        ...ok,
        categoryKey: OTHER_CATEGORY_VALUE,
        customCategory,
      }).success;
    expect(parse("")).toBe(false);
    expect(parse("Security")).toBe(true);
  });
});
