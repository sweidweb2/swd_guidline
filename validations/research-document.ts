import { z } from "zod";

import {
  RESEARCH_DOCUMENTS_FOLDER,
  RESEARCH_DOCUMENT_TYPES,
} from "@/constants/research-documents";
import { documentUploadSchema } from "@/validations/document";
import { pricingFileNameSchema } from "@/validations/pricing-file";
import { researchIdSchema } from "@/validations/research";

export const researchDocumentIdSchema = z.uuid("Invalid document");

/** Same file-name rules as every other file (1–150 chars, no slashes). */
export const researchDocumentNameSchema = pricingFileNameSchema;

/** What the browser says about a file before it uploads it. */
export const researchDocumentUploadSchema = documentUploadSchema.extend({
  researchId: researchIdSchema,
});
export type ResearchDocumentUploadInput = z.input<
  typeof researchDocumentUploadSchema
>;

/** Row to save once the file is in Storage. */
export const researchDocumentSchema = z.object({
  researchId: researchIdSchema,
  name: researchDocumentNameSchema,
  path: z.string().max(300),
});
export type ResearchDocumentInput = z.input<typeof researchDocumentSchema>;

const FILE_RE = new RegExp(
  `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(${Object.keys(RESEARCH_DOCUMENT_TYPES).join("|")})$`,
);

/** True for researches/<user>/<research>/<uuid>.<ext>, and nothing else. */
export function isResearchDocumentPath(
  path: string,
  userId: string,
  researchId: string,
): boolean {
  const prefix = `${RESEARCH_DOCUMENTS_FOLDER}/${userId}/${researchId}/`;
  return path.startsWith(prefix) && FILE_RE.test(path.slice(prefix.length));
}
