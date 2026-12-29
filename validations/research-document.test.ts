import { describe, expect, it } from "vitest";

import { isViewableDocument } from "@/constants/research-documents";
import {
  isResearchDocumentPath,
  researchDocumentUploadSchema,
} from "@/validations/research-document";

const U = "11111111-1111-4111-8111-111111111111";
const R = "22222222-2222-4222-8222-222222222222";
const F = "33333333-3333-4333-8333-333333333333";

describe("isResearchDocumentPath", () => {
  it("accepts a file in the owner's folder for that research", () => {
    expect(isResearchDocumentPath(`researches/${U}/${R}/${F}.pdf`, U, R)).toBe(
      true,
    );
  });

  it.each([
    `researches/${R}/${R}/${F}.pdf`,
    `researches/${U}/${F}/${F}.pdf`,
    `researches/${U}/${R}/${F}.exe`,
    `researches/${U}/${R}/x/${F}.pdf`,
    `researches/${U}/${R}/../${F}.pdf`,
    `researches/${U}/${R}/${F}.pdf.exe`,
  ])("refuses %s", (path) => {
    expect(isResearchDocumentPath(path, U, R)).toBe(false);
  });
});

describe("researchDocumentUploadSchema", () => {
  const ok = { researchId: R, name: "Paper.pdf", size: 10 };
  it("accepts documents and refuses other files", () => {
    const passes = (v: object) =>
      researchDocumentUploadSchema.safeParse({ ...ok, ...v }).success;
    expect(passes({})).toBe(true);
    expect(passes({ name: "Slides.PPTX" })).toBe(true);
    expect(passes({ name: "run.exe" })).toBe(false);
    expect(passes({ name: "page.html" })).toBe(false);
    expect(passes({ size: 0 })).toBe(false);
    expect(passes({ size: 25 * 1024 * 1024 + 1 })).toBe(false);
    expect(passes({ researchId: "x" })).toBe(false);
  });
});

describe("isViewableDocument", () => {
  it("shows PDFs and text in the page, not Office files", () => {
    expect(isViewableDocument("a.PDF")).toBe(true);
    expect(isViewableDocument("a.txt")).toBe(true);
    expect(isViewableDocument("a.docx")).toBe(false);
  });
});
