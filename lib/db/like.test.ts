import { describe, expect, it } from "vitest";

import { likePattern } from "@/lib/db/like";

describe("likePattern", () => {
  it("wraps the query for a contains match", () => {
    expect(likePattern("hero")).toBe("%hero%");
  });

  it("escapes LIKE wildcards and backslashes", () => {
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});
