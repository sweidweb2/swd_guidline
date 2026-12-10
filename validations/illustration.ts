import { z } from "zod";

import { ILLUSTRATION_LIMITS } from "@/constants/illustrations";
import { looksLikeSvg } from "@/lib/svg";

/** Create / edit form, also the server action payload. */
export const illustrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      ILLUSTRATION_LIMITS.nameMin,
      `Name must be at least ${ILLUSTRATION_LIMITS.nameMin} characters`,
    )
    .max(
      ILLUSTRATION_LIMITS.nameMax,
      `Name must be at most ${ILLUSTRATION_LIMITS.nameMax} characters`,
    ),
  svg: z
    .string()
    .trim()
    .min(1, "Paste the SVG code")
    .max(
      ILLUSTRATION_LIMITS.svgMax,
      `SVG must be at most ${ILLUSTRATION_LIMITS.svgMax.toLocaleString("en")} characters`,
    )
    .refine(
      looksLikeSvg,
      "Paste SVG code that starts with <svg and ends with </svg>",
    ),
});

export const illustrationIdSchema = z.uuid("Invalid illustration");

export type IllustrationInput = z.input<typeof illustrationSchema>;
export type IllustrationValues = z.output<typeof illustrationSchema>;
