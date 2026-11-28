import { describe, expect, it } from "vitest";

import { getInitials } from "@/lib/initials";

describe("getInitials", () => {
  it("uses first and last word", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
  });

  it("uses two letters for a single word", () => {
    expect(getInitials("Admin")).toBe("AD");
  });

  it("falls back for empty names", () => {
    expect(getInitials("   ")).toBe("?");
  });
});
