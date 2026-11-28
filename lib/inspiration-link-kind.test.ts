import { describe, expect, it } from "vitest";

import { getInspirationLinkKind } from "@/lib/inspiration-link-kind";

describe("getInspirationLinkKind", () => {
  it("detects Instagram", () => {
    expect(getInspirationLinkKind("https://www.instagram.com/sweid53")).toBe(
      "instagram",
    );
  });

  it("detects X and Twitter", () => {
    expect(getInspirationLinkKind("https://x.com/AliSweid638342")).toBe("x");
    expect(getInspirationLinkKind("https://twitter.com/someone")).toBe("x");
  });

  it("marks everything else as other", () => {
    expect(getInspirationLinkKind("https://etkan.org")).toBe("other");
    expect(getInspirationLinkKind("https://original-iq.com")).toBe("other");
  });
});
