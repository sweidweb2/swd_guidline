import { z } from "zod";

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
    .max(PAGE_DETAILS_LIMITS.descriptionMax, "Description is too long"),
});

export type PageDetailsInput = z.input<typeof pageDetailsSchema>;
export type PageDetailsValues = z.output<typeof pageDetailsSchema>;
