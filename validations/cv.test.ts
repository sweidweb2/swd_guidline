import { describe, expect, it } from "vitest";

import { cvFormSchema, cvSectionFormSchema } from "@/validations/cv";

const base = {
  name: "Ali Sweid",
  jobTitle: "",
  address: "",
  email: "",
  phone: "",
  linkedinUrl: "",
};

describe("cvFormSchema", () => {
  it("only needs a name; empty fields become null", () => {
    expect(cvFormSchema.parse(base)).toEqual({
      name: "Ali Sweid",
      jobTitle: null,
      address: null,
      email: null,
      phone: null,
      linkedinUrl: null,
    });
  });

  it("normalizes email and LinkedIn", () => {
    const out = cvFormSchema.parse({
      ...base,
      email: " Ali@Example.COM ",
      linkedinUrl: "linkedin.com/in/ali-sweid-27114b270/",
      phone: "+961 70 123 456",
    });
    expect(out.email).toBe("ali@example.com");
    expect(out.linkedinUrl).toBe(
      "https://www.linkedin.com/in/ali-sweid-27114b270",
    );
    expect(out.phone).toBe("+961 70 123 456");
  });

  it("re-parses its own output", () => {
    const once = cvFormSchema.parse({
      ...base,
      linkedinUrl: "https://www.linkedin.com/in/abc",
    });
    expect(cvFormSchema.parse(once)).toEqual(once);
  });

  it.each([
    ["name", "A"],
    ["email", "nope"],
    ["phone", "call me"],
    ["linkedinUrl", "https://evil.com/in/abc"],
    ["linkedinUrl", "linkedin.com/company/x/about"],
  ])("rejects bad %s %s", (field, value) => {
    expect(cvFormSchema.safeParse({ ...base, [field]: value }).success).toBe(
      false,
    );
  });
});

describe("cvSectionFormSchema", () => {
  it("requires a name and caps body length", () => {
    expect(
      cvSectionFormSchema.safeParse({ name: "Experience", body: "<p>x</p>" })
        .success,
    ).toBe(true);
    expect(cvSectionFormSchema.safeParse({ name: "E", body: "" }).success).toBe(
      false,
    );
    expect(
      cvSectionFormSchema.safeParse({
        name: "Experience",
        body: "x".repeat(30_001),
      }).success,
    ).toBe(false);
  });
});

describe("cvSectionPositionSchema", () => {
  it("accepts 1..30 whole numbers only", async () => {
    const { cvSectionPositionSchema } = await import("@/validations/cv");
    expect(cvSectionPositionSchema.safeParse(1).success).toBe(true);
    expect(cvSectionPositionSchema.safeParse(30).success).toBe(true);
    for (const bad of [0, -1, 1.5, 31]) {
      expect(cvSectionPositionSchema.safeParse(bad).success).toBe(false);
    }
  });
});
