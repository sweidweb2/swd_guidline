import { describe, expect, it } from "vitest";

import { CONCEPT_LIMITS } from "@/constants/concepts";
import {
  conceptFormSchema,
  conceptIdSchema,
  conceptPositionSchema,
} from "@/validations/concept";

const valid = { name: "Closures", order: 1, resources: "" };

describe("conceptFormSchema", () => {
  it("keeps the name on one trimmed line and coerces the order", () => {
    const parsed = conceptFormSchema.parse({
      ...valid,
      name: "  Event\n loop ",
      order: "3",
    });
    expect(parsed.name).toBe("Event loop");
    expect(parsed.order).toBe(3);
  });

  it("allows empty resources", () => {
    expect(conceptFormSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an empty or too long name", () => {
    for (const name of ["", "   ", "x".repeat(CONCEPT_LIMITS.nameMax + 1)]) {
      expect(conceptFormSchema.safeParse({ ...valid, name }).success).toBe(
        false,
      );
    }
    expect(
      conceptFormSchema.safeParse({
        ...valid,
        name: "x".repeat(CONCEPT_LIMITS.nameMax),
      }).success,
    ).toBe(true);
  });

  it("rejects too long resources", () => {
    expect(
      conceptFormSchema.safeParse({
        ...valid,
        resources: "x".repeat(CONCEPT_LIMITS.resourcesMax + 1),
      }).success,
    ).toBe(false);
  });

  it("enforces a whole order in range", () => {
    for (const order of [0, -1, 1.5, CONCEPT_LIMITS.maxConcepts + 1, ""]) {
      expect(conceptFormSchema.safeParse({ ...valid, order }).success).toBe(
        false,
      );
    }
  });
});

describe("conceptPositionSchema / conceptIdSchema", () => {
  it("accepts positions 1..max only", () => {
    expect(conceptPositionSchema.safeParse(1).success).toBe(true);
    expect(
      conceptPositionSchema.safeParse(CONCEPT_LIMITS.maxConcepts).success,
    ).toBe(true);
    expect(conceptPositionSchema.safeParse(0).success).toBe(false);
    expect(conceptPositionSchema.safeParse(2.5).success).toBe(false);
    expect(conceptPositionSchema.safeParse("2").success).toBe(false);
  });

  it("only accepts uuids", () => {
    expect(conceptIdSchema.safeParse("nope").success).toBe(false);
    expect(
      conceptIdSchema.safeParse("0b5f6f8e-3c4f-4d2a-9b1e-2f6d8c7a1e33").success,
    ).toBe(true);
  });
});
