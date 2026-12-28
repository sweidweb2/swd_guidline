import { z } from "zod";

import { RESOURCE_CONCEPT_LIMITS } from "@/constants/resource-concepts";
import { categoryFields, checkCustomCategory } from "@/validations/document";
import { categorySchema } from "@/validations/inspiration";

const { nameMax, explanationMax, resourcesMax } = RESOURCE_CONCEPT_LIMITS;

const contentFields = {
  // The name is one line: pasted line breaks become spaces.
  name: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, "Enter a name")
        .max(nameMax, `Name must be at most ${nameMax} characters`),
    ),
  explanation: z
    .string()
    .trim()
    .min(1, "Enter an explanation")
    .max(
      explanationMax,
      `Explanation must be at most ${explanationMax} characters`,
    ),
  resources: z
    .string()
    .trim()
    .max(resourcesMax, `Resources must be at most ${resourcesMax} characters`),
};

export const resourceConceptIdSchema = z.uuid("Invalid concept");

/** What the server actions accept. */
export const resourceConceptSchema = z.object({
  category: categorySchema,
  ...contentFields,
});
export type ResourceConceptInput = z.input<typeof resourceConceptSchema>;

/** The form: an existing category, or "Other" with a new one. */
export const resourceConceptFormSchema = z
  .object({ ...categoryFields, ...contentFields })
  .superRefine(checkCustomCategory);
export type ResourceConceptFormInput = z.input<
  typeof resourceConceptFormSchema
>;
export type ResourceConceptFormValues = z.output<
  typeof resourceConceptFormSchema
>;
