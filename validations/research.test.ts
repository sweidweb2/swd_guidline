import { describe, expect, it } from "vitest";

import {
  isOwnResearchImagePath,
  researchFormSchema,
  researchSearchSchema,
} from "@/validations/research";

const USER = "11111111-1111-4111-8111-111111111111";
const FILE = "0b6f2a8e-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
const base = {
  title: "",
  category: "AI",
  body: "<p>Hi</p>",
  markdown: "",
  isLtr: true,
  speaker: "",
  references: "",
};

describe("researchFormSchema", () => {
  it("allows an empty title (taken from the text)", () => {
    expect(researchFormSchema.safeParse(base).success).toBe(true);
  });

  it("needs text or markdown", () => {
    const r = researchFormSchema.safeParse({
      ...base,
      body: "",
      markdown: " ",
    });
    expect(r.success).toBe(false);
    expect(
      researchFormSchema.safeParse({ ...base, body: "", markdown: "# md" })
        .success,
    ).toBe(true);
  });

  it("needs a category and caps lengths", () => {
    expect(
      researchFormSchema.safeParse({ ...base, category: " " }).success,
    ).toBe(false);
    expect(
      researchFormSchema.safeParse({ ...base, title: "t".repeat(151) }).success,
    ).toBe(false);
    expect(
      researchFormSchema.safeParse({ ...base, markdown: "m".repeat(50_001) })
        .success,
    ).toBe(false);
  });
});

describe("researchFormSchema isLtr", () => {
  it("needs a boolean direction", () => {
    expect(
      researchFormSchema.safeParse({ ...base, isLtr: false }).success,
    ).toBe(true);
    const noDirection: Partial<typeof base> = { ...base };
    delete noDirection.isLtr;
    expect(researchFormSchema.safeParse(noDirection).success).toBe(false);
    expect(
      researchFormSchema.safeParse({ ...base, isLtr: "rtl" }).success,
    ).toBe(false);
  });
});

describe("researchFormSchema title", () => {
  it("joins wrapped / pasted lines into one line", () => {
    const parsed = researchFormSchema.parse({
      ...base,
      title: "  First line\n  second\tline ",
    });
    expect(parsed.title).toBe("First line second line");
  });
});

describe("researchFormSchema speaker and references", () => {
  it("are optional and trimmed", () => {
    const parsed = researchFormSchema.parse({ ...base, speaker: "  Dr. A  " });
    expect(parsed.speaker).toBe("Dr. A");
    expect(researchFormSchema.parse(base).references).toBe("");
  });

  it("limit their length", () => {
    expect(
      researchFormSchema.safeParse({ ...base, speaker: "x".repeat(121) })
        .success,
    ).toBe(false);
    expect(
      researchFormSchema.safeParse({ ...base, references: "x".repeat(20_001) })
        .success,
    ).toBe(false);
  });
});

describe("isOwnResearchImagePath", () => {
  it("accepts the user's own folder only", () => {
    expect(
      isOwnResearchImagePath(`researches/${USER}/${FILE}.webp`, USER),
    ).toBe(true);
    expect(
      isOwnResearchImagePath(`researches/${FILE}/${FILE}.webp`, USER),
    ).toBe(false);
    expect(isOwnResearchImagePath(`researches/${USER}/${FILE}.png`, USER)).toBe(
      false,
    );
    expect(isOwnResearchImagePath(`covers/${USER}/${FILE}.webp`, USER)).toBe(
      false,
    );
    expect(isOwnResearchImagePath(null, USER)).toBe(false);
  });
});

describe("researchSearchSchema", () => {
  it("needs 2–100 characters", () => {
    expect(researchSearchSchema.safeParse("a").success).toBe(false);
    expect(researchSearchSchema.safeParse(" ab ").success).toBe(true);
    expect(researchSearchSchema.safeParse("x".repeat(101)).success).toBe(false);
  });
});
