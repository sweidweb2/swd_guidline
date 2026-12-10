import { z } from "zod";

import { ILLUSTRATION_LIMITS } from "@/constants/illustrations";
import { looksLikeSvg } from "@/lib/svg";
import { findSvgProblem } from "@/lib/svg-safety";

/** Letters/numbers from any language, plus a few separators. */
const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} .,'&()_-]*$/u;

/**
 * Create / edit form, also the server action payload — the browser and the
 * server run these exact rules.
 */
export const illustrationSchema = z.object({
  name: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(
          ILLUSTRATION_LIMITS.nameMin,
          `Name must be at least ${ILLUSTRATION_LIMITS.nameMin} characters`,
        )
        .max(
          ILLUSTRATION_LIMITS.nameMax,
          `Name must be at most ${ILLUSTRATION_LIMITS.nameMax} characters`,
        )
        .regex(
          NAME_RE,
          "Use letters, numbers, spaces and - _ . , ' & ( ) — starting with a letter or number",
        ),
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
    )
    .superRefine((svg, ctx) => {
      const problem = findSvgProblem(svg);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
});

export const illustrationIdSchema = z.uuid("Invalid illustration");

export type IllustrationInput = z.input<typeof illustrationSchema>;
export type IllustrationValues = z.output<typeof illustrationSchema>;
