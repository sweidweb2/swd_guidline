import { describe, expect, it } from "vitest";

import { formatAmount } from "@/constants/pricings";
import {
  isOwnCoverPath,
  pricingFormSchema,
  pricingWithProjectSchema,
} from "@/validations/my-pricing";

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
      freelanceProjectId: null,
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

const U = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
const F = "a1c3e5f7-1234-4abc-9def-0123456789ab";

describe("isOwnCoverPath", () => {
  it("accepts the user's own webp/jpg cover", () => {
    expect(isOwnCoverPath(`covers/${U}/${F}.webp`, U)).toBe(true);
    expect(isOwnCoverPath(`covers/${U}/${F}.jpg`, U)).toBe(true);
  });
  it("rejects other users, other folders, types and shapes", () => {
    expect(isOwnCoverPath(`covers/${OTHER}/${F}.webp`, U)).toBe(false);
    expect(isOwnCoverPath(`pricings/${U}/${F}.webp`, U)).toBe(false);
    expect(isOwnCoverPath(`covers/${U}/${F}.png`, U)).toBe(false);
    expect(isOwnCoverPath(`covers/${U}/x/${F}.webp`, U)).toBe(false);
    expect(isOwnCoverPath(`covers/${U}/${F}.webp.exe`, U)).toBe(false);
    expect(isOwnCoverPath(null, U)).toBe(false);
  });
});

describe("pricing project", () => {
  const base = { projectName: "Ab", totalAmount: "100" };
  const id = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";

  it("is optional in the base schema and must be a uuid", () => {
    expect(pricingFormSchema.parse(base).freelanceProjectId).toBeNull();
    expect(
      pricingFormSchema.parse({ ...base, freelanceProjectId: "" })
        .freelanceProjectId,
    ).toBeNull();
    expect(
      pricingFormSchema.safeParse({ ...base, freelanceProjectId: "x" }).success,
    ).toBe(false);
  });

  it("is required when creating (or keeping a connection)", () => {
    expect(pricingWithProjectSchema.safeParse(base).success).toBe(false);
    expect(
      pricingWithProjectSchema.parse({ ...base, freelanceProjectId: id })
        .freelanceProjectId,
    ).toBe(id);
  });
});
