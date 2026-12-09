import { describe, expect, it } from "vitest";

import { parseViewMode } from "@/constants/view-mode";

describe("parseViewMode", () => {
  it("accepts preview and defaults everything else to edit", () => {
    expect(parseViewMode("preview")).toBe("preview");
    expect(parseViewMode("edit")).toBe("edit");
    expect(parseViewMode(undefined)).toBe("edit");
    expect(parseViewMode("anything")).toBe("edit");
  });
});
