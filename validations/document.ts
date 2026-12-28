import { z } from "zod";

import {
  DOCUMENT_LIMITS,
  DOCUMENT_PATH_RE,
  DOCUMENT_TYPES_LABEL,
  isDocumentExt,
} from "@/constants/documents";
import { fileExtension } from "@/constants/pricing-files";
import {
  categorySchema,
  OTHER_CATEGORY_VALUE,
} from "@/validations/inspiration";
import { pricingFileNameSchema } from "@/validations/pricing-file";

const MAX_MB = DOCUMENT_LIMITS.maxBytes / 1024 / 1024;

/** Same file-name rules as pricing files (1–150 chars, no slashes). */
const documentNameSchema = pricingFileNameSchema;

export const documentIdSchema = z.uuid("Invalid document");
export const documentPathSchema = z
  .string()
  .regex(DOCUMENT_PATH_RE, "Invalid upload");

/** What the browser says about a file before it uploads it. */
export const documentUploadSchema = z.object({
  name: documentNameSchema.refine(
    (name) => isDocumentExt(fileExtension(name)),
    `Allowed types: ${DOCUMENT_TYPES_LABEL}`,
  ),
  size: z
    .number()
    .int()
    .positive("The file is empty")
    .max(DOCUMENT_LIMITS.maxBytes, `Files can be at most ${MAX_MB} MB`),
});
export type DocumentUploadInput = z.input<typeof documentUploadSchema>;

/** Row to save once the file is in Storage. */
export const documentSchema = z.object({
  category: categorySchema,
  name: documentNameSchema,
  path: documentPathSchema,
});
export type DocumentInput = z.input<typeof documentSchema>;

/** Edit: the file itself never changes. */
export const documentUpdateSchema = z.object({
  category: categorySchema,
  name: documentNameSchema,
});
export type DocumentUpdateInput = z.input<typeof documentUpdateSchema>;

/** An existing category, or "Other" (then customCategory is required). */
export const categoryFields = {
  categoryKey: z.string().min(1, "Pick a category"),
  customCategory: z.string().optional(),
};

export function checkCustomCategory(
  value: { categoryKey: string; customCategory?: string },
  ctx: z.RefinementCtx,
) {
  if (value.categoryKey !== OTHER_CATEGORY_VALUE) return;
  const parsed = categorySchema.safeParse(value.customCategory ?? "");
  if (!parsed.success) {
    ctx.addIssue({
      code: "custom",
      path: ["customCategory"],
      message: parsed.error.issues[0]?.message ?? "Enter a category",
    });
  }
}

/** Add form (the files are checked separately). */
export const documentAddFormSchema = z
  .object(categoryFields)
  .superRefine(checkCustomCategory);
export type DocumentAddFormInput = z.input<typeof documentAddFormSchema>;
export type DocumentAddFormValues = z.output<typeof documentAddFormSchema>;

/** Edit form. */
export const documentEditFormSchema = z
  .object({ ...categoryFields, name: documentNameSchema })
  .superRefine(checkCustomCategory);
export type DocumentEditFormInput = z.input<typeof documentEditFormSchema>;
export type DocumentEditFormValues = z.output<typeof documentEditFormSchema>;

/**
 * Client-side check of a picked file (same rules the server applies).
 * Returns an error message, or null when the file is fine.
 */
export function checkDocumentFile(file: {
  name: string;
  size: number;
}): string | null {
  const parsed = documentUploadSchema.safeParse({
    name: file.name,
    size: file.size,
  });
  return parsed.success
    ? null
    : (parsed.error.issues[0]?.message ?? "Invalid file");
}
