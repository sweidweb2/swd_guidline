import { describe, expect, it } from "vitest";

import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";
import {
  inspirationImageFormSchema,
  inspirationImageIdSchema,
  inspirationImageSchema,
  inspirationImageUploadExtSchema,
} from "@/validations/inspiration-image";

const UUID = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";
const PATH = `images/${UUID}.webp`;

describe("inspirationImageFormSchema", () => {
  it("accepts an existing category and an orientation", () => {
    expect(
      inspirationImageFormSchema.safeParse({
        categoryKey: "Landing pages",
        orientation: "vertical",
      }).success,
    ).toBe(true);
  });

  it("requires an orientation from the three presets", () => {
    for (const orientation of ["", "diagonal", undefined]) {
      const result = inspirationImageFormSchema.safeParse({
        categoryKey: "UI",
        orientation,
      });
      expect(result.success).toBe(false);
    }
  });

  it("validates a new category only when Other is chosen", () => {
    const base = { categoryKey: OTHER_CATEGORY_VALUE, orientation: "square" };
    const bad = inspirationImageFormSchema.safeParse({
      ...base,
      customCategory: "<script>",
    });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["customCategory"]);
    expect(
      inspirationImageFormSchema.safeParse({ ...base, customCategory: "Hero" })
        .success,
    ).toBe(true);
  });
});

describe("inspirationImageSchema (server payload)", () => {
  const valid = {
    category: "Hero",
    orientation: "horizontal",
    imagePath: PATH,
  };

  it("accepts webp and jpg uploads in the images folder", () => {
    expect(inspirationImageSchema.safeParse(valid).success).toBe(true);
    expect(
      inspirationImageSchema.safeParse({
        ...valid,
        imagePath: `images/${UUID}.jpg`,
      }).success,
    ).toBe(true);
  });

  it.each([
    `projects/${UUID}.webp`,
    `images/${UUID}.png`,
    `images/../${UUID}.webp`,
    `images/not-a-uuid.webp`,
    `https://evil.test/images/${UUID}.webp`,
    `images/${UUID}.webp?x=1`,
    "",
  ])("rejects the path %j", (imagePath) => {
    expect(
      inspirationImageSchema.safeParse({ ...valid, imagePath }).success,
    ).toBe(false);
  });

  it("trims the category and rejects unsafe text", () => {
    expect(
      inspirationImageSchema.parse({ ...valid, category: "  Hero  " }).category,
    ).toBe("Hero");
    expect(
      inspirationImageSchema.safeParse({ ...valid, category: "<b>x</b>" })
        .success,
    ).toBe(false);
  });
});

describe("ids and upload types", () => {
  it("checks ids and allowed upload extensions", () => {
    expect(inspirationImageIdSchema.safeParse(UUID).success).toBe(true);
    expect(inspirationImageIdSchema.safeParse("1").success).toBe(false);
    expect(inspirationImageUploadExtSchema.safeParse("webp").success).toBe(
      true,
    );
    expect(inspirationImageUploadExtSchema.safeParse("jpg").success).toBe(true);
    expect(inspirationImageUploadExtSchema.safeParse("svg").success).toBe(
      false,
    );
  });
});
