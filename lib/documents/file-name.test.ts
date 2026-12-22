import { describe, expect, it } from "vitest";

import { DOCUMENT_LIMITS } from "@/constants/documents";
import { withStoredExtension } from "@/lib/documents/file-name";

const PATH = "files/6f1d2c3b-1a2b-4c3d-8e9f-0a1b2c3d4e5f.pdf";

describe("withStoredExtension", () => {
  it("keeps a name that already has the extension, in any case", () => {
    expect(withStoredExtension("Contract.pdf", PATH)).toBe("Contract.pdf");
    expect(withStoredExtension("Contract.PDF", PATH)).toBe("Contract.PDF");
  });
  it("adds a missing or different extension", () => {
    expect(withStoredExtension("Contract", PATH)).toBe("Contract.pdf");
    expect(withStoredExtension("Contract v1.2", PATH)).toBe(
      "Contract v1.2.pdf",
    );
    expect(withStoredExtension("عقد", PATH)).toBe("عقد.pdf");
  });
  it("stays within the name limit", () => {
    const name = withStoredExtension("a".repeat(DOCUMENT_LIMITS.nameMax), PATH);
    expect(name).toHaveLength(DOCUMENT_LIMITS.nameMax);
    expect(name.endsWith(".pdf")).toBe(true);
  });
});
