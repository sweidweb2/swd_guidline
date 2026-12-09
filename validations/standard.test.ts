import { describe, expect, it } from "vitest";

import { standardFormSchema } from "@/validations/standard";

const base = {
  name: "Landing page",
  platform: "",
  priceRange: "",
  note: "",
  parentId: "",
};

describe("standardFormSchema", () => {
  it("only needs a name; empty fields become null", () => {
    expect(standardFormSchema.parse(base)).toEqual({
      name: "Landing page",
      platform: null,
      priceRange: null,
      note: null,
      parentId: null,
    });
  });

  it("keeps text fields and a valid parent", () => {
    const out = standardFormSchema.parse({
      ...base,
      platform: " WordPress ",
      priceRange: "$500 – $1,500",
      parentId: "0b8c3f5e-1d2a-4b3c-9d8e-7f6a5b4c3d2e",
    });
    expect(out.platform).toBe("WordPress");
    expect(out.priceRange).toBe("$500 – $1,500");
    expect(standardFormSchema.parse(out)).toEqual(out);
  });

  it.each([
    ["name", "A"],
    ["platform", "x".repeat(61)],
    ["priceRange", "x".repeat(81)],
    ["note", "x".repeat(1001)],
    ["parentId", "not-a-uuid"],
  ])("rejects bad %s", (field, value) => {
    expect(
      standardFormSchema.safeParse({ ...base, [field]: value }).success,
    ).toBe(false);
  });
});
