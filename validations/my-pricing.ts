import { z } from "zod";

import { PRICING_LIMITS } from "@/constants/pricings";

/** "1,250.5" → "1250.5"; numbers pass through as text. */
function amountText(value: string | number) {
  return typeof value === "number"
    ? String(value)
    : value.trim().replace(/[\s,$]/g, "");
}

const AMOUNT_RE = /^\d{1,8}(\.\d{1,2})?$/;

/** Same schema for the form (zodResolver) and the server actions. */
export const pricingFormSchema = z.object({
  projectName: z
    .string()
    .trim()
    .min(
      PRICING_LIMITS.projectNameMin,
      `Project name must be at least ${PRICING_LIMITS.projectNameMin} characters`,
    )
    .max(
      PRICING_LIMITS.projectNameMax,
      `Project name must be at most ${PRICING_LIMITS.projectNameMax} characters`,
    ),
  totalAmount: z
    .union([z.string(), z.number()])
    .transform(amountText)
    .refine((v) => v.length > 0, "Enter the total amount")
    .refine(
      (v) => v.length === 0 || AMOUNT_RE.test(v),
      "Enter an amount like 2500 or 2500.50 (max 2 decimals)",
    )
    .transform(Number)
    .refine(
      (n) => n <= PRICING_LIMITS.amountMax,
      `Total must be at most ${PRICING_LIMITS.amountMax.toLocaleString("en-US")}`,
    ),
  /** Optional hourly rate; "" or null → null. */
  hourPrice: z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => (v === null || v === undefined ? "" : amountText(v)))
    .refine(
      (v) => v.length === 0 || AMOUNT_RE.test(v),
      "Enter an hour price like 25 or 25.50 (max 2 decimals)",
    )
    .transform((v) => (v.length === 0 ? null : Number(v)))
    .refine(
      (n) => n === null || n <= PRICING_LIMITS.hourPriceMax,
      `Hour price must be at most ${PRICING_LIMITS.hourPriceMax.toLocaleString("en-US")}`,
    ),
  /** The freelance project this pricing is for; "" or null → null. */
  freelanceProjectId: z
    .union([z.literal(""), z.uuid("Pick a project from the list")])
    .nullish()
    .transform((v) => v || null),
});

/**
 * The pricing's project with a "must be set" rule: a new pricing needs one,
 * and so does a pricing that already has one (it can be moved, not
 * disconnected). Older pricings without a project can still be saved.
 */
export const pricingWithProjectSchema = pricingFormSchema.refine(
  (v) => v.freelanceProjectId !== null,
  {
    path: ["freelanceProjectId"],
    message: "Pick the project this pricing is for",
  },
);

export const pricingIdSchema = z.uuid("Invalid pricing");

export type PricingFormInput = z.input<typeof pricingFormSchema>;
export type PricingFormValues = z.output<typeof pricingFormSchema>;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * A cover image path the user may save: covers/<their id>/<uuid>.<webp|jpg>
 * (same rule as the pricings_cover_image_path check). null = no cover.
 */
export function isOwnCoverPath(path: unknown, userId: string): boolean {
  if (typeof path !== "string") return false;
  return new RegExp(`^covers/${userId}/${UUID}\\.(webp|jpg)$`).test(path);
}
