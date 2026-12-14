import { z } from "zod";

import {
  fileExtension,
  isPricingFileExt,
  PRICING_FILE_LIMITS,
  PRICING_FILE_TYPES_LABEL,
} from "@/constants/pricing-files";

// Control characters and path separators are never part of a file name.
const BAD_NAME_CHARS = /[\u0000-\u001f\u007f/\\]/;

/** Display name of a file: trimmed, 1–150 chars, no slashes or control chars. */
export const pricingFileNameSchema = z
  .string()
  .trim()
  .min(PRICING_FILE_LIMITS.nameMin, "Enter a file name")
  .max(
    PRICING_FILE_LIMITS.nameMax,
    `File name must be at most ${PRICING_FILE_LIMITS.nameMax} characters`,
  )
  .refine((v) => !BAD_NAME_CHARS.test(v), "File name can't contain / or \\");

export const pricingFileIdSchema = z.uuid("Invalid file");

/** What the browser says about a file before it uploads it. */
export const pricingFileUploadSchema = z
  .object({
    pricingId: z.uuid("Invalid pricing"),
    name: pricingFileNameSchema,
    size: z
      .number()
      .int()
      .positive("The file is empty")
      .max(
        PRICING_FILE_LIMITS.maxBytes,
        `Files can be at most ${PRICING_FILE_LIMITS.maxBytes / 1024 / 1024} MB`,
      ),
  })
  .refine((v) => isPricingFileExt(fileExtension(v.name)), {
    message: `Allowed types: ${PRICING_FILE_TYPES_LABEL}`,
    path: ["name"],
  });

export type PricingFileUploadInput = z.input<typeof pricingFileUploadSchema>;

/** Rename form. */
export const pricingFileRenameSchema = z.object({
  name: pricingFileNameSchema,
});
export type PricingFileRenameInput = z.input<typeof pricingFileRenameSchema>;
export type PricingFileRenameValues = z.output<typeof pricingFileRenameSchema>;

/**
 * Client-side check of a picked file (same rules the server applies).
 * Returns an error message, or null when the file is fine.
 */
export function checkPricingFile(file: { name: string; size: number }) {
  const ext = fileExtension(file.name);
  if (!isPricingFileExt(ext)) {
    return `“${file.name}” isn't allowed. Allowed types: ${PRICING_FILE_TYPES_LABEL}`;
  }
  if (file.size <= 0) return `“${file.name}” is empty`;
  if (file.size > PRICING_FILE_LIMITS.maxBytes) {
    return `“${file.name}” is larger than ${PRICING_FILE_LIMITS.maxBytes / 1024 / 1024} MB`;
  }
  if (file.name.trim().length > PRICING_FILE_LIMITS.nameMax) {
    return `“${file.name.slice(0, 40)}…” has a name longer than ${PRICING_FILE_LIMITS.nameMax} characters`;
  }
  return null;
}
