import { z } from "zod";

import { MAX_TABLE_COLUMNS, tablesFit } from "@/lib/rich-text/tables";

/** Name + rich-text description of a lifecycle step page. */
export const PAGE_DETAILS_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  descriptionMax: 50000,
} as const;

export const pageDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      PAGE_DETAILS_LIMITS.nameMin,
      `Name must be at least ${PAGE_DETAILS_LIMITS.nameMin} characters`,
    )
    .max(
      PAGE_DETAILS_LIMITS.nameMax,
      `Name must be at most ${PAGE_DETAILS_LIMITS.nameMax} characters`,
    ),
  description: z
    .string()
    .max(PAGE_DETAILS_LIMITS.descriptionMax, "Text is too long")
    .refine(tablesFit, `Tables can have at most ${MAX_TABLE_COLUMNS} columns`),
});

export type PageDetailsInput = z.input<typeof pageDetailsSchema>;
export type PageDetailsValues = z.output<typeof pageDetailsSchema>;
