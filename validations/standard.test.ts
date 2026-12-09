import { describe, expect, it } from "vitest";

import { standardFormSchema } from "@/validations/standard";

const base = {
  name: "Landing page",
  platform: "",
  isRange: false,
  hours: "",
  minHours: "",
  maxHours: "",
  note: "",
  parentId: "",
};

describe("standardFormSchema", () => {
  it("only needs a name; empty fields become null", () => {
    expect(standardFormSchema.parse(base)).toEqual({
      name: "Landing page",
      platform: null,
      isRange: false,
      hours: null,
      minHours: null,
      maxHours: null,
      note: null,
      parentId: null,
    });
  });

  it("keeps text fields and a valid parent", () => {
    const out = standardFormSchema.parse({
      ...base,
      platform: "web",
      isRange: true,
      minHours: "20",
      maxHours: "40",
      parentId: "0b8c3f5e-1d2a-4b3c-9d8e-7f6a5b4c3d2e",
    });
    expect(out.platform).toBe("web");
    expect([out.hours, out.minHours, out.maxHours]).toEqual([null, 20, 40]);
    expect(standardFormSchema.parse(out)).toEqual(out);
  });

  it.each([
    ["name", "A"],
    ["platform", "WordPress"],
    ["hours", "abc"],
    ["note", "x".repeat(1001)],
    ["parentId", "not-a-uuid"],
  ])("rejects bad %s", (field, value) => {
    expect(
      standardFormSchema.safeParse({ ...base, [field]: value }).success,
    ).toBe(false);
  });
});

describe("hours", () => {
  const parse = (v: Record<string, unknown>) =>
    standardFormSchema.safeParse({ ...base, ...v });

  it("single value: number, one decimal, > 0", () => {
    expect(parse({ hours: "40" }).data?.hours).toBe(40);
    expect(parse({ hours: "2.5" }).data?.hours).toBe(2.5);
    for (const bad of ["0", "-1", "2.55", "10001", "1e3"]) {
      expect(parse({ hours: bad }).success).toBe(false);
    }
  });

  it("range needs both ends with min < max", () => {
    expect(
      parse({ isRange: true, minHours: "0", maxHours: "8" }).data,
    ).toMatchObject({ hours: null, minHours: 0, maxHours: 8 });
    expect(parse({ isRange: true, minHours: "20" }).success).toBe(false);
    expect(parse({ isRange: true, maxHours: "20" }).success).toBe(false);
    expect(
      parse({ isRange: true, minHours: "40", maxHours: "20" }).success,
    ).toBe(false);
    expect(
      parse({ isRange: true, minHours: "20", maxHours: "20" }).success,
    ).toBe(false);
  });

  it("keeps only the chosen mode's values", () => {
    expect(
      parse({ isRange: false, hours: "10", minHours: "5", maxHours: "9" }).data,
    ).toMatchObject({ hours: 10, minHours: null, maxHours: null });
    expect(
      parse({ isRange: true, hours: "10", minHours: "5", maxHours: "9" }).data,
    ).toMatchObject({ hours: null, minHours: 5, maxHours: 9 });
  });
});

describe("formatHours", () => {
  it("formats single values and ranges", async () => {
    const { formatHours } = await import("@/constants/standards");
    expect(formatHours({ hours: 40, minHours: null, maxHours: null })).toBe(
      "40 hours",
    );
    expect(formatHours({ hours: 1, minHours: null, maxHours: null })).toBe(
      "1 hour",
    );
    expect(formatHours({ hours: null, minHours: 20, maxHours: 40.5 })).toBe(
      "20 – 40.5 hours",
    );
    expect(
      formatHours({ hours: null, minHours: null, maxHours: null }),
    ).toBeNull();
  });
});
