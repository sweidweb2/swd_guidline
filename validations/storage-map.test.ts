import { describe, expect, it } from "vitest";

import { isTrackedBucket } from "@/constants/storage-map";
import { deleteStorageFileSchema } from "@/validations/storage-map";

const ok = { bucketId: "project-images", path: "projects/a.jpg" };

describe("deleteStorageFileSchema", () => {
  it("accepts a tracked bucket and a normal path", () => {
    expect(deleteStorageFileSchema.safeParse(ok).success).toBe(true);
  });
  it("rejects unknown buckets and unsafe paths", () => {
    for (const bad of [
      { ...ok, bucketId: "mystery" },
      { ...ok, path: "/projects/a.jpg" },
      { ...ok, path: "projects/" },
      { ...ok, path: "projects//a.jpg" },
      { ...ok, path: "projects/../x.jpg" },
      { ...ok, path: "a" },
      { ...ok, path: `p/${"a".repeat(600)}` },
    ]) {
      expect(deleteStorageFileSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("isTrackedBucket", () => {
  it("knows the app's buckets", () => {
    expect(isTrackedBucket("pricing-files")).toBe(true);
    expect(isTrackedBucket("mystery")).toBe(false);
  });
});
