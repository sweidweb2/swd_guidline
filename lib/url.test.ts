import { describe, expect, it } from "vitest";

import { hostLabel } from "@/lib/url";

describe("hostLabel", () => {
  it("strips www from the hostname", () => {
    expect(hostLabel("https://www.example.com/a?b=1")).toBe("example.com");
  });

  it("returns non-URLs unchanged", () => {
    expect(hostLabel("not a url")).toBe("not a url");
  });
});
