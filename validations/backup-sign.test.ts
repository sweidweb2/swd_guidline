import { describe, expect, it } from "vitest";

import { backupSignRequestSchema } from "@/validations/backup";

const UUID = "0b6f2a8e-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

describe("backupSignRequestSchema", () => {
  it("accepts pricing files in the private bucket", () => {
    const parsed = backupSignRequestSchema.safeParse({
      bucket: "pricing-files",
      paths: [
        `covers/${UUID}/${UUID}.webp`,
        `pricings/${UUID}/${UUID}/${UUID}.pdf`,
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("refuses public or unknown buckets", () => {
    for (const bucket of ["project-images", "inspiration-images", "x"]) {
      expect(
        backupSignRequestSchema.safeParse({
          bucket,
          paths: [`images/${UUID}.webp`],
        }).success,
      ).toBe(false);
    }
  });

  it("refuses odd paths, empty and oversized batches", () => {
    const bad = (paths: string[]) =>
      backupSignRequestSchema.safeParse({ bucket: "pricing-files", paths })
        .success;
    expect(bad(["../secret.txt"])).toBe(false);
    expect(bad([])).toBe(false);
    expect(
      bad(Array.from({ length: 101 }, () => `covers/${UUID}/${UUID}.webp`)),
    ).toBe(false);
  });
});
