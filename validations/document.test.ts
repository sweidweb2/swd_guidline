import { describe, expect, it } from "vitest";

import {
  DOCUMENT_LIMITS,
  DOCUMENT_PATH_RE,
  DOCUMENT_TYPES,
} from "@/constants/documents";
import { isSafeImagePath } from "@/lib/backup/images";
import {
  checkDocumentFile,
  documentAddFormSchema,
  documentSchema,
} from "@/validations/document";
import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";

const UUID = "6f1d2c3b-1a2b-4c3d-8e9f-0a1b2c3d4e5f";

describe("document paths", () => {
  it("accepts every allowed type, and the backup can fetch it", () => {
    for (const ext of Object.keys(DOCUMENT_TYPES)) {
      expect(`files/${UUID}.${ext}`).toMatch(DOCUMENT_PATH_RE);
      expect(isSafeImagePath(`files/${UUID}.${ext}`)).toBe(true);
    }
  });
  it("rejects other folders, types and traversal", () => {
    for (const bad of [
      `other/${UUID}.pdf`,
      `files/${UUID}.exe`,
      `files/../${UUID}.pdf`,
      `files/${UUID}/x.pdf`,
      "files/report.pdf",
    ]) {
      expect(bad).not.toMatch(DOCUMENT_PATH_RE);
    }
  });
});

describe("checkDocumentFile", () => {
  it("passes good files and explains bad ones", () => {
    expect(checkDocumentFile({ name: "عقد.PDF", size: 10 })).toBeNull();
    expect(checkDocumentFile({ name: "a.exe", size: 10 })).toMatch(/Allowed/);
    expect(checkDocumentFile({ name: "noext", size: 10 })).toMatch(/Allowed/);
    expect(checkDocumentFile({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(
      checkDocumentFile({ name: "a.pdf", size: DOCUMENT_LIMITS.maxBytes + 1 }),
    ).toMatch(/25 MB/);
  });
});

describe("documentSchema", () => {
  const ok = {
    category: "Contracts",
    name: "NDA.pdf",
    path: `files/${UUID}.pdf`,
  };
  it("needs a category, a name and a valid path", () => {
    expect(documentSchema.safeParse(ok).success).toBe(true);
    expect(documentSchema.safeParse({ ...ok, category: "" }).success).toBe(
      false,
    );
    expect(documentSchema.safeParse({ ...ok, name: " " }).success).toBe(false);
    expect(documentSchema.safeParse({ ...ok, path: "x.pdf" }).success).toBe(
      false,
    );
  });
});

describe("documentAddFormSchema", () => {
  it("requires a name for a new category", () => {
    const parse = (v: unknown) => documentAddFormSchema.safeParse(v).success;
    expect(parse({ categoryKey: "" })).toBe(false);
    expect(parse({ categoryKey: "Contracts" })).toBe(true);
    expect(parse({ categoryKey: OTHER_CATEGORY_VALUE })).toBe(false);
    expect(
      parse({ categoryKey: OTHER_CATEGORY_VALUE, customCategory: "Legal" }),
    ).toBe(true);
  });
});
