import { z } from "zod";

import { CONCEPT_LIMITS } from "@/constants/concepts";

const { nameMin, nameMax, resourcesMax, maxConcepts } = CONCEPT_LIMITS;

/** A display position (1 = first). The database clamps it to 1..n. */
export const conceptPositionSchema = z
  .number({ error: "Enter a display order" })
  .int("Display order must be a whole number")
  .min(1, "Display order starts at 1")
  .max(maxConcepts, `Display order must be at most ${maxConcepts}`);

/** Same schema for the form (zodResolver) and the server actions. */
export const conceptFormSchema = z.object({
  // The name is one line: pasted line breaks become spaces.
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(nameMin, "Enter a name")
        .max(nameMax, `Name must be at most ${nameMax} characters`),
    ),
  order: z.coerce
    .number<string | number>({ error: "Enter a display order" })
    .int("Display order must be a whole number")
    .min(1, "Display order starts at 1")
    .max(maxConcepts, `Display order must be at most ${maxConcepts}`),
  /** Editor HTML ("" when empty); sanitized again on the server. */
  resources: z
    .string()
    .max(
      resourcesMax,
      `Resources must be at most ${resourcesMax.toLocaleString("en-US")} characters`,
    ),
});

export const conceptIdSchema = z.uuid("Invalid concept");

export type ConceptFormInput = z.input<typeof conceptFormSchema>;
export type ConceptFormValues = z.output<typeof conceptFormSchema>;
