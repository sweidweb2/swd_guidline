import { z } from "zod";

import { PROMPT_LIMITS, PROMPT_SEARCH } from "@/constants/prompts";

/** Same schema for the form (zodResolver) and the server actions. */
export const promptFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(PROMPT_LIMITS.titleMin, "Enter a title")
    .max(
      PROMPT_LIMITS.titleMax,
      `Title must be at most ${PROMPT_LIMITS.titleMax} characters`,
    ),
  // Not trimmed inside: indentation and blank lines matter in markdown.
  prompt: z
    .string()
    .refine(
      (v) => v.trim().length >= PROMPT_LIMITS.promptMin,
      "Write the prompt",
    )
    .refine(
      (v) => v.length <= PROMPT_LIMITS.promptMax,
      `Prompt must be at most ${PROMPT_LIMITS.promptMax.toLocaleString("en-US")} characters`,
    ),
});

export const promptIdSchema = z.uuid("Invalid prompt");

/** ?q= of the full-text prompt search. */
export const promptSearchSchema = z
  .string()
  .trim()
  .min(PROMPT_SEARCH.minQuery)
  .max(PROMPT_SEARCH.maxQuery);

export type PromptFormInput = z.input<typeof promptFormSchema>;
export type PromptFormValues = z.output<typeof promptFormSchema>;
