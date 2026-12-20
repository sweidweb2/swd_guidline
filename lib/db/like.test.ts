import { describe, expect, it } from "vitest";

import { likePattern, orIlike } from "@/lib/db/like";

describe("likePattern", () => {
  it("wraps the query for a contains match", () => {
    expect(likePattern("hero")).toBe("%hero%");
  });

  it("escapes LIKE wildcards and backslashes", () => {
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});

describe("orIlike", () => {
  it("ORs a quoted, escaped ilike filter over every column", () => {
    // LIKE escape (\%) doubled for PostgREST's quoted value, quotes escaped.
    const value = String.raw`"%a,b \"c\" 5\\%%"`;
    expect(orIlike(["title", "category"], 'a,b "c" 5%')).toBe(
      `title.ilike.${value},category.ilike.${value}`,
    );
  });
});
