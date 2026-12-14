import { z } from "zod";

import {
  IMAGE_ORIENTATIONS,
  INSPIRATION_IMAGE_PATH_RE,
  INSPIRATION_IMAGE_UPLOAD_TYPES,
} from "@/constants/inspiration-images";
import {
  categorySchema,
  OTHER_CATEGORY_VALUE,
} from "@/validations/inspiration";

const orientationSchema = z.enum(IMAGE_ORIENTATIONS, {
  error: "Pick an orientation",
});

/**
 * Create / edit modal: categoryKey is an existing category or "Other" (then
 * customCategory is required). The image itself is checked separately.
 */
export const inspirationImageFormSchema = z
  .object({
    categoryKey: z.string().min(1, "Pick a category"),
    customCategory: z.string().optional(),
    orientation: orientationSchema,
  })
  .superRefine((value, ctx) => {
    if (value.categoryKey !== OTHER_CATEGORY_VALUE) return;
    const parsed = categorySchema.safeParse(value.customCategory ?? "");
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        path: ["customCategory"],
        message: parsed.error.issues[0]?.message ?? "Enter a category",
      });
    }
  });

/** Server action payload: resolved category + the uploaded object's path. */
export const inspirationImageSchema = z.object({
  category: categorySchema,
  orientation: orientationSchema,
  imagePath: z.string().regex(INSPIRATION_IMAGE_PATH_RE, "Invalid image"),
});

export const inspirationImageIdSchema = z.uuid("Invalid image");

/** Extension asked for when minting an upload URL. */
export const inspirationImageUploadExtSchema = z.enum(
  Object.values(INSPIRATION_IMAGE_UPLOAD_TYPES),
  { error: "Unsupported image type" },
);

export type InspirationImageFormInput = z.input<
  typeof inspirationImageFormSchema
>;
export type InspirationImageFormValues = z.output<
  typeof inspirationImageFormSchema
>;
export type InspirationImageInput = z.input<typeof inspirationImageSchema>;
