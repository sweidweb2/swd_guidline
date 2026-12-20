"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { PRICING_ID } from "@/constants/pricing";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { MAX_TABLE_COLUMNS, tablesFit } from "@/lib/rich-text/tables";
import { createClient } from "@/lib/supabase/server";
import { PAGE_DETAILS_LIMITS } from "@/validations/page-details";
import {
  updatePricingSchema,
  type UpdatePricingInput,
} from "@/validations/pricing";
import { updatedAtSchema } from "@/validations/version";

export type PricingActionResult =
  | { status: "success"; description: string; updatedAt: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

/**
 * Saves the pricing page. The form's rich-text field is `description`;
 * it is stored in the `body` column.
 */
export async function updatePricing(
  input: UpdatePricingInput,
  /** `updatedAt` of the content the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<PricingActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updatePricingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error);
  }
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };

  const body = isRichTextEmpty(parsed.data.description)
    ? ""
    : sanitizeRichText(parsed.data.description);
  if (body.length > PAGE_DETAILS_LIMITS.descriptionMax) {
    return { status: "validation_error", message: "Body is too long" };
  }
  if (!tablesFit(body)) {
    return {
      status: "validation_error",
      message: `Tables can have at most ${MAX_TABLE_COLUMNS} columns`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing")
    .update({ name: parsed.data.name, body, updated_by: user.id })
    .eq("id", PRICING_ID)
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, updated_at")
    .maybeSingle();

  if (error) return internalError("actions.pricing", error);
  if (!data) return { status: "error", message: STALE_MESSAGE };

  revalidatePath(ROUTES.pricingGuide);
  return { status: "success", description: body, updatedAt: data.updated_at };
}
