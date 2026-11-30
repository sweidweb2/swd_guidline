import { describe, expect, it } from "vitest";

import { DOC_LIMITS } from "@/constants/scope-definition";
import {
  createDocSchema,
  docSchema,
  updateDocSchema,
} from "@/validations/scope-definition";

const valid = {
  coverName: "Scope checklist",
  coverDescription: "What to lock before work starts.",
  name: "Scope definition checklist",
  description: "<p>Intro</p>",
  body: "<p>Body</p>",
};

describe("docSchema", () => {
  it("accepts a valid doc and trims text fields", () => {
    const parsed = docSchema.parse({ ...valid, coverName: "  Scope  " });
    expect(parsed.coverName).toBe("Scope");
  });

  it("enforces lengths on every field", () => {
    const tooLong = (n: number) => "a".repeat(n + 1);
    const cases = [
      { coverName: "a" },
      { coverName: tooLong(DOC_LIMITS.coverNameMax) },
      { coverDescription: tooLong(DOC_LIMITS.coverDescriptionMax) },
      { name: "a" },
      { name: tooLong(DOC_LIMITS.nameMax) },
      { description: tooLong(DOC_LIMITS.descriptionMax) },
      { body: tooLong(DOC_LIMITS.bodyMax) },
    ];
    for (const patch of cases) {
      expect(docSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
    }
  });

  it("allows empty cover description, description and body", () => {
    expect(
      docSchema.safeParse({
        ...valid,
        coverDescription: "",
        description: "",
        body: "",
      }).success,
    ).toBe(true);
  });
});

describe("create/update schemas", () => {
  it("create needs only cover + name", () => {
    expect(
      createDocSchema.safeParse({
        coverName: "Cover",
        coverDescription: "",
        name: "Name",
      }).success,
    ).toBe(true);
  });

  it("update requires a uuid id", () => {
    expect(updateDocSchema.safeParse({ ...valid, id: "nope" }).success).toBe(
      false,
    );
  });
});
