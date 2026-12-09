import { describe, expect, it } from "vitest";

import { formatAmount } from "@/constants/pricings";
import { pricingFormSchema } from "@/validations/my-pricing";

describe("pricingFormSchema", () => {
  it("parses amounts with commas, $ and spaces", () => {
    expect(
      pricingFormSchema.parse({
        projectName: " Sweid Web ",
        totalAmount: "$2,499.90",
      }),
    ).toEqual({
      projectName: "Sweid Web",
      totalAmount: 2499.9,
      hourPrice: null,
    });
    expect(
      pricingFormSchema.parse({ projectName: "Ab", totalAmount: 0 })
        .totalAmount,
    ).toBe(0);
  });

  it("re-parses its own output", () => {
    const once = pricingFormSchema.parse({
      projectName: "Ab",
      totalAmount: "1250.5",
    });
    expect(pricingFormSchema.parse(once)).toEqual(once);
  });

  it.each([
    ["", "empty"],
    ["-5", "negative"],
    ["1.234", "3 decimals"],
    ["abc", "text"],
    ["10000000.01", "over the max"],
    ["1e5", "exponent"],
  ])("rejects %s (%s)", (totalAmount) => {
    expect(
      pricingFormSchema.safeParse({ projectName: "Ab", totalAmount }).success,
    ).toBe(false);
  });

  it("rejects short names", () => {
    expect(
      pricingFormSchema.safeParse({ projectName: "A", totalAmount: "1" })
        .success,
    ).toBe(false);
  });
});

describe("formatAmount", () => {
  it("formats USD with 2 decimals", () => {
    expect(formatAmount(2499.9)).toBe("$2,499.90");
  });
});

describe("hourPrice", () => {
  it("is optional and parsed like the total", () => {
    const parse = (hourPrice: unknown) =>
      pricingFormSchema.safeParse({
        projectName: "Ab",
        totalAmount: "100",
        hourPrice,
      });
    expect(parse("").data?.hourPrice).toBeNull();
    expect(parse(undefined).data?.hourPrice).toBeNull();
    expect(parse("$25.50").data?.hourPrice).toBe(25.5);
    expect(parse(30).data?.hourPrice).toBe(30);
    for (const bad of ["-1", "1.234", "abc", "10000.01"]) {
      expect(parse(bad).success).toBe(false);
    }
  });
});
