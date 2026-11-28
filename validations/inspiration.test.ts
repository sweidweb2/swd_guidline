import { describe, expect, it } from "vitest";

import {
  createInspirationFormSchema,
  createInspirationSchema,
  normalizeInspirationPath,
  OTHER_CATEGORY_VALUE,
  resolveInspirationCategory,
  stripInspirationLinkPrefix,
} from "@/validations/inspiration";

describe("stripInspirationLinkPrefix", () => {
  it("removes http(s) so the field stays domain-only", () => {
    expect(stripInspirationLinkPrefix("https://etkan.org")).toBe("etkan.org");
    expect(stripInspirationLinkPrefix("http://example.com/path")).toBe(
      "example.com/path",
    );
    expect(stripInspirationLinkPrefix(" example.com ")).toBe("example.com");
  });
});

describe("normalizeInspirationPath", () => {
  it("always prefixes https://", () => {
    expect(normalizeInspirationPath("etkan.org")).toBe("https://etkan.org");
    expect(normalizeInspirationPath("https://example.com")).toBe(
      "https://example.com",
    );
  });
});

describe("createInspirationFormSchema", () => {
  it("accepts domain-only path and normalizes to https", () => {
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
        path: "localhost",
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

  it("requires custom category when Other is selected", () => {
    const parsed = createInspirationFormSchema.safeParse({
      path: "example.com",
      categoryKey: OTHER_CATEGORY_VALUE,
      customCategory: "",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts Other with a custom category", () => {
    const parsed = createInspirationFormSchema.safeParse({
      path: "example.com",
      categoryKey: OTHER_CATEGORY_VALUE,
      customCategory: " Gallery ",
    });
    expect(parsed.success).toBe(true);
  });
});

describe("createInspirationSchema", () => {
  it("rejects empty category", () => {
    const parsed = createInspirationSchema.safeParse({
      path: "example.com",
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
