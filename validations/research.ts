import { z } from "zod";

import { RESEARCH_LIMITS, RESEARCH_SEARCH } from "@/constants/researches";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * Same schema for the form (zodResolver) and the server actions. The title
 * may be left empty: the first words of the text are used instead.
 */
export const researchFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(
        RESEARCH_LIMITS.titleMax,
        `Title must be at most ${RESEARCH_LIMITS.titleMax} characters`,
      ),
    category: z
      .string()
      .trim()
      .min(1, "Enter a category")
      .max(
        RESEARCH_LIMITS.categoryMax,
        `Category must be at most ${RESEARCH_LIMITS.categoryMax} characters`,
      ),
    /** Editor HTML ("" when empty); sanitized again on the server. */
    body: z.string().max(RESEARCH_LIMITS.bodyMax, "The text is too long"),
    // Not trimmed inside: indentation and blank lines matter in markdown.
    markdown: z
      .string()
      .refine(
        (v) => v.length <= RESEARCH_LIMITS.markdownMax,
        `Markdown must be at most ${RESEARCH_LIMITS.markdownMax.toLocaleString("en-US")} characters`,
      ),
    /** Text direction: true = English (LTR), false = Arabic (RTL). */
    isLtr: z.boolean(),
  })
  .refine((v) => v.body.trim() !== "" || v.markdown.trim() !== "", {
    message: "Write the research text or add markdown",
    path: ["body"],
  });

export const researchIdSchema = z.uuid("Invalid research");

export const researchSearchSchema = z
  .string()
  .trim()
  .min(RESEARCH_SEARCH.minQuery)
  .max(RESEARCH_SEARCH.maxQuery);

/** A cover path in the user's own folder: researches/<user>/<uuid>.<ext>. */
export function isOwnResearchImagePath(path: unknown, userId: string): boolean {
  if (typeof path !== "string") return false;
  return new RegExp(`^researches/${userId}/${UUID}\\.(webp|jpg)$`).test(path);
}

export type ResearchFormInput = z.input<typeof researchFormSchema>;
export type ResearchFormValues = z.output<typeof researchFormSchema>;
