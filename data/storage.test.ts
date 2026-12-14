// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc }),
}));

const { getStorageUsage } = await import("@/data/storage");

afterEach(() => vi.clearAllMocks());

describe("getStorageUsage", () => {
  it("sums the buckets", async () => {
    rpc.mockResolvedValue({
      data: [
        { bucket_id: "inspiration-images", bytes: 3_000_000, objects: 3 },
        { bucket_id: "project-images", bytes: "1500000", objects: "2" },
      ],
      error: null,
    });
    await expect(getStorageUsage()).resolves.toEqual({
      totalBytes: 4_500_000,
      buckets: [
        { id: "inspiration-images", bytes: 3_000_000, objects: 3 },
        { id: "project-images", bytes: 1_500_000, objects: 2 },
      ],
    });
    expect(rpc).toHaveBeenCalledWith("storage_usage");
  });

  it("returns null when the RPC fails (e.g. not an admin)", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    await expect(getStorageUsage()).resolves.toBeNull();
  });
});
