import { describe, expect, it } from "vitest";

import {
  createInspirationFormSchema,
  createInspirationSchema,
  normalizeInspirationPath,
  OTHER_CATEGORY_VALUE,
  resolveInspirationCategory,
} from "@/validations/inspiration";

describe("normalizeInspirationPath", () => {
  it("forces https and strips spaces", () => {
    expect(normalizeInspirationPath(" etkan.org ")).toBe("https://etkan.org");
    expect(normalizeInspirationPath("http://example.com")).toBe(
      "https://example.com",
    );
  });
});

describe("createInspirationFormSchema", () => {
  it("accepts an existing category and normalizes path", () => {
    const parsed = createInspirationFormSchema.safeParse({
      path: "etkan.org",
      categoryKey: "Portfolio",
      customCategory: "",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.path).toBe("https://etkan.org");
    }
  });

  it("rejects localhost and bare hostnames", () => {
    expect(
      createInspirationFormSchema.safeParse({
        path: "https://localhost",
        categoryKey: "Portfolio",
      }).success,
    ).toBe(false);

    expect(
      createInspirationFormSchema.safeParse({
        path: "notaurl",
        categoryKey: "Portfolio",
      }).success,
    ).toBe(false);
  });

  it("rejects non-https schemes after normalize only if invalid domain", () => {
    expect(
      createInspirationFormSchema.safeParse({
        path: "ftp://files.example.com",
        categoryKey: "Portfolio",
      }).success,
    ).toBe(false);
  });

  it("requires custom category when Other is selected", () => {
    const parsed = createInspirationFormSchema.safeParse({
      path: "https://example.com",
      categoryKey: OTHER_CATEGORY_VALUE,
      customCategory: "",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts Other with a custom category", () => {
    const parsed = createInspirationFormSchema.safeParse({
      path: "https://example.com",
      categoryKey: OTHER_CATEGORY_VALUE,
      customCategory: " Gallery ",
    });
    expect(parsed.success).toBe(true);
  });
});

describe("createInspirationSchema", () => {
  it("rejects empty category", () => {
    const parsed = createInspirationSchema.safeParse({
      path: "https://example.com",
      category: " ",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("resolveInspirationCategory", () => {
  it("returns custom text for Other", () => {
    expect(resolveInspirationCategory(OTHER_CATEGORY_VALUE, "  Docs  ")).toBe(
      "Docs",
    );
  });

  it("returns the selected key otherwise", () => {
    expect(resolveInspirationCategory("Product")).toBe("Product");
  });
});
