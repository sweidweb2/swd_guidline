import { z } from "zod";

import { DOC_LIMITS } from "@/constants/scope-definition";

export {
  pageDetailsSchema as updateScopeDefinitionSchema,
  type PageDetailsInput as UpdateScopeDefinitionInput,
} from "@/validations/page-details";

const L = DOC_LIMITS;
const between = (field: string, min: number, max: number) =>
  `${field} must be ${min}–${max} characters`;

/** Every field of a doc — used by the details-page form and updates. */
export const docSchema = z.object({
  coverName: z
    .string()
    .trim()
    .min(L.coverNameMin, between("Cover name", L.coverNameMin, L.coverNameMax))
    .max(L.coverNameMax, between("Cover name", L.coverNameMin, L.coverNameMax)),
  coverDescription: z
    .string()
    .trim()
    .max(
      L.coverDescriptionMax,
      `Cover description must be at most ${L.coverDescriptionMax} characters`,
    ),
  name: z
    .string()
    .trim()
    .min(L.nameMin, between("Name", L.nameMin, L.nameMax))
    .max(L.nameMax, between("Name", L.nameMin, L.nameMax)),
  description: z
    .string()
    .max(
      L.descriptionMax,
      `Description is too long (max ${L.descriptionMax.toLocaleString("en-US")} characters of formatted text)`,
    ),
  body: z
    .string()
    .max(
      L.bodyMax,
      `Body is too long (max ${L.bodyMax.toLocaleString("en-US")} characters of formatted text)`,
    ),
});

/** "Add document" dialog: cover + name; description/body are written after. */
export const createDocSchema = docSchema.pick({
  coverName: true,
  coverDescription: true,
  name: true,
});

const docIdSchema = z.uuid("Invalid document");

export const updateDocSchema = docSchema.extend({ id: docIdSchema });
export const deleteDocSchema = z.object({ id: docIdSchema });
export const docIdParamSchema = docIdSchema;

export type DocFormInput = z.input<typeof docSchema>;
export type DocFormValues = z.output<typeof docSchema>;
export type CreateDocInput = z.input<typeof createDocSchema>;
export type CreateDocValues = z.output<typeof createDocSchema>;
export type UpdateDocInput = z.input<typeof updateDocSchema>;
export type DeleteDocInput = z.input<typeof deleteDocSchema>;
