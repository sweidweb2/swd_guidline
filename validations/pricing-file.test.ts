import { describe, expect, it } from "vitest";

import { fileExtension, PRICING_FILE_LIMITS } from "@/constants/pricing-files";
import { formatBytes } from "@/lib/format-bytes";
import {
  checkPricingFile,
  pricingFileNameSchema,
  pricingFileUploadSchema,
} from "@/validations/pricing-file";

const PRICING = "6f1d2c3b-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const MB = 1024 * 1024;

describe("fileExtension", () => {
  it("lower-cases the last extension", () => {
    expect(fileExtension("Quote.V2.PDF")).toBe("pdf");
  });
  it("is empty without one, or for dot files", () => {
    expect(fileExtension("README")).toBe("");
    expect(fileExtension(".env")).toBe("");
  });
});

describe("formatBytes", () => {
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(25 * MB)).toBe("25 MB");
  });
});

describe("pricingFileNameSchema", () => {
  it("trims and accepts normal names", () => {
    expect(pricingFileNameSchema.parse("  Quote v2.pdf ")).toBe("Quote v2.pdf");
  });
  it("rejects empty, too long, slashes and control chars", () => {
    expect(pricingFileNameSchema.safeParse("   ").success).toBe(false);
    expect(
      pricingFileNameSchema.safeParse(
        "a".repeat(PRICING_FILE_LIMITS.nameMax + 1),
      ).success,
    ).toBe(false);
    expect(pricingFileNameSchema.safeParse("../x.pdf").success).toBe(false);
    expect(pricingFileNameSchema.safeParse("a\\b.pdf").success).toBe(false);
    expect(pricingFileNameSchema.safeParse("a\nb.pdf").success).toBe(false);
  });
});

describe("pricingFileUploadSchema", () => {
  const ok = { pricingId: PRICING, name: "Spec.docx", size: 2 * MB };
  it("accepts an allowed file", () => {
    expect(pricingFileUploadSchema.safeParse(ok).success).toBe(true);
  });
  it("rejects bad type, size and pricing id", () => {
    expect(
      pricingFileUploadSchema.safeParse({ ...ok, name: "run.exe" }).success,
    ).toBe(false);
    expect(
      pricingFileUploadSchema.safeParse({ ...ok, name: "noext" }).success,
    ).toBe(false);
    expect(pricingFileUploadSchema.safeParse({ ...ok, size: 0 }).success).toBe(
      false,
    );
    expect(
      pricingFileUploadSchema.safeParse({ ...ok, size: 25 * MB + 1 }).success,
    ).toBe(false);
    expect(
      pricingFileUploadSchema.safeParse({ ...ok, pricingId: "x" }).success,
    ).toBe(false);
  });
});

describe("checkPricingFile", () => {
  it("passes good files and explains bad ones", () => {
    expect(checkPricingFile({ name: "a.pdf", size: 10 })).toBeNull();
    expect(checkPricingFile({ name: "a.svg", size: 10 })).toMatch(
      /isn't allowed/,
    );
    expect(checkPricingFile({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(checkPricingFile({ name: "a.pdf", size: 26 * MB })).toMatch(/25 MB/);
  });
});
