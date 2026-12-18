import { describe, expect, it } from "vitest";

import {
  startupInvestorFiltersSchema,
  startupInvestorSchema,
} from "@/validations/startup-investor";

const base = {
  name: "Acme Ventures",
  website: "",
  referralLink: "",
  referralPlatform: "",
  goal: "",
  note: "",
};

describe("startupInvestorSchema", () => {
  it("needs only a name; empty optionals become null", () => {
    const r = startupInvestorSchema.parse(base);
    expect(r).toEqual({
      name: "Acme Ventures",
      website: null,
      referralLink: null,
      referralPlatform: null,
      goal: null,
      note: null,
    });
    expect(
      startupInvestorSchema.safeParse({ ...base, name: "  " }).success,
    ).toBe(false);
  });

  it("adds https:// to bare domains and rejects bad URLs", () => {
    expect(
      startupInvestorSchema.parse({ ...base, website: "acme.vc" }).website,
    ).toBe("https://acme.vc");
    expect(
      startupInvestorSchema.parse({
        ...base,
        referralLink: "http://x.io/r?a=1",
      }).referralLink,
    ).toBe("http://x.io/r?a=1");
    for (const bad of [
      "javascript:alert(1)",
      "ftp://x.io",
      "localhost",
      "a b.com",
    ]) {
      expect(
        startupInvestorSchema.safeParse({ ...base, website: bad }).success,
      ).toBe(false);
    }
  });

  it("caps lengths", () => {
    expect(
      startupInvestorSchema.safeParse({ ...base, name: "n".repeat(121) })
        .success,
    ).toBe(false);
    expect(
      startupInvestorSchema.safeParse({ ...base, goal: "g".repeat(301) })
        .success,
    ).toBe(false);
    expect(
      startupInvestorSchema.safeParse({ ...base, note: "n".repeat(2001) })
        .success,
    ).toBe(false);
    expect(
      startupInvestorSchema.safeParse({
        ...base,
        referralPlatform: "p".repeat(61),
      }).success,
    ).toBe(false);
  });
});

describe("startupInvestorFiltersSchema", () => {
  it("falls back safely on bad values", () => {
    expect(
      startupInvestorFiltersSchema.parse({ page: "-3", q: "x".repeat(500) }),
    ).toEqual({ q: "", platform: "", page: 1 });
    expect(
      startupInvestorFiltersSchema.parse({
        page: "2",
        q: " vc ",
        platform: "LinkedIn",
      }),
    ).toEqual({ q: "vc", platform: "LinkedIn", page: 2 });
  });
});
