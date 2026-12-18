import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const { searchFilterValue } = await import("@/data/startup-investors");

describe("searchFilterValue", () => {
  it("quotes the pattern", () => {
    expect(searchFilterValue("acme")).toBe('"%acme%"');
  });

  it("keeps LIKE wildcards literal through PostgREST unescaping", () => {
    // PostgREST turns \\\\ into \\, leaving \\% for LIKE (a literal %).
    expect(searchFilterValue("50%")).toBe('"%50\\\\%%"');
    expect(searchFilterValue("a_b")).toBe('"%a\\\\_b%"');
  });

  it("escapes quotes, commas and parentheses stay inside the quotes", () => {
    expect(searchFilterValue('say "hi", (ok)')).toBe('"%say \\"hi\\", (ok)%"');
  });
});
