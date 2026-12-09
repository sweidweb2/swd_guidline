"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants/routes";
import { getVerifiedAdminUser } from "@/data/auth";
import { dbErrorMessage } from "@/lib/actions";
import { PRICING_ID } from "@/data/pricing";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { MAX_TABLE_COLUMNS, tablesFit } from "@/lib/rich-text/tables";
import { createClient } from "@/lib/supabase/server";
import { PAGE_DETAILS_LIMITS } from "@/validations/page-details";
import {
  updatePricingSchema,
  type UpdatePricingInput,
} from "@/validations/pricing";

export type PricingActionResult =
  | { status: "success"; description: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

/**
 * Saves the pricing page. The form's rich-text field is `description`;
 * it is stored in the `body` column.
 */
export async function updatePricing(
  input: UpdatePricingInput,
): Promise<PricingActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = updatePricingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid data",
    };
  }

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
    .select("id")
    .maybeSingle();

  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricing", error),
    };
  if (!data) {
    return {
      status: "error",
      message: "Nothing was saved — the page content is missing",
    };
  }

  revalidatePath(ROUTES.pricingGuide);
  return { status: "success", description: body };
}
