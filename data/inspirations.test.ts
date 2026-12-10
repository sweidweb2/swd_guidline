// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: <T>(fn: T) => fn }));

const order = vi.fn();
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({
    from: () => ({ select: () => ({ order }) }),
  }),
}));

const { getInspirationCategories, getInspirations } =
  await import("@/data/inspirations");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("getInspirations", () => {
  it("maps rows to cards with a host title", async () => {
    order.mockResolvedValue({
      data: [
        {
          id: "1",
          path: "https://www.example.com/x",
          category: "Design",
          starred: true,
        },
      ],
      error: null,
    });
    await expect(getInspirations()).resolves.toEqual([
      {
        id: "1",
        url: "https://www.example.com/x",
        category: "Design",
        title: "example.com",
        starred: true,
      },
    ]);
  });

  it("throws database errors at runtime", async () => {
    order.mockResolvedValue({ data: null, error: new Error("boom") });
    await expect(getInspirations()).rejects.toThrow("boom");
  });

  it("prerenders an empty list during the build (placeholder CI creds)", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    order.mockResolvedValue({ data: null, error: new Error("no db") });
    await expect(getInspirations()).resolves.toEqual([]);
  });
});

describe("getInspirationCategories", () => {
  it("dedupes, trims, drops blanks and sorts without another query", () => {
    const item = (category: string) => ({
      id: category,
      url: "https://x.com",
      title: "x.com",
      category,
    });
    expect(
      getInspirationCategories([
        item("Design"),
        item(" Apps "),
        item("Design"),
        item("  "),
        item("Branding"),
      ]),
    ).toEqual(["Apps", "Branding", "Design"]);
  });
});
