import { z } from "zod";

import {
  STANDARD_LIMITS,
  STANDARD_PLATFORM_VALUES,
} from "@/constants/standards";

/** Optional text: trimmed, "" or null → null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .nullish()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(max, `${label} must be at most ${max} characters`))
    .transform((v) => v || null);

/** Same schema for the form (zodResolver) and the server actions. */
export const standardFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      STANDARD_LIMITS.nameMin,
      `Name must be at least ${STANDARD_LIMITS.nameMin} characters`,
    )
    .max(
      STANDARD_LIMITS.nameMax,
      `Name must be at most ${STANDARD_LIMITS.nameMax} characters`,
    ),
  /** "" in the form's select = no platform. */
  platform: z
    .string()
    .nullish()
    .transform((v) => v || null)
    .pipe(
      z
        .enum(STANDARD_PLATFORM_VALUES, {
          error: "Choose a platform from the list",
        })
        .nullable(),
    ),
  hoursRange: optionalText(STANDARD_LIMITS.hoursRangeMax, "Hours range"),
  note: optionalText(STANDARD_LIMITS.noteMax, "Note"),
  /** "" in the form's select = no parent (top level). */
  parentId: z
    .string()
    .nullish()
    .transform((v) => v || null)
    .pipe(z.uuid("Invalid parent").nullable()),
});

export const standardIdSchema = z.uuid("Invalid standard");

export type StandardFormInput = z.input<typeof standardFormSchema>;
export type StandardFormValues = z.output<typeof standardFormSchema>;
