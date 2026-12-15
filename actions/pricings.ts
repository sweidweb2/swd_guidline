"use server";

import { revalidatePath } from "next/cache";

import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { PRICING_LIMITS } from "@/constants/pricings";
import { publicPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { dbErrorMessage, validationError } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import {
  pricingFormSchema,
  pricingIdSchema,
  type PricingFormInput,
} from "@/validations/my-pricing";

export type PricingActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<PricingActionResult, { status: "success" }>;

const SIGNED_OUT: Failure = {
  status: "error",
  message: "You must be signed in",
};

function revalidatePricings() {
  revalidatePath(publicPath("pricings"));
}

export async function createPricing(
  input: PricingFormInput,
): Promise<PricingActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsed = pricingFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("pricings")
    .select("id", { count: "exact", head: true });
  if (countError)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", countError),
    };
  if ((count ?? 0) >= PRICING_LIMITS.maxPricings) {
    return {
      status: "error",
      message: `You can have at most ${PRICING_LIMITS.maxPricings} pricings`,
    };
  }

  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("pricings")
    .insert({
      project_name: parsed.data.projectName,
      total_amount: parsed.data.totalAmount,
      hour_price: parsed.data.hourPrice,
    })
    .select("id")
    .single();
  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", error),
    };

  revalidatePricings();
  return { status: "success", id: data.id };
}

export async function updatePricing(
  id: string,
  input: PricingFormInput,
): Promise<PricingActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = pricingIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid pricing" };
  const parsed = pricingFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // RLS only lets the owner update; no row back means not found / not yours.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .update({
      project_name: parsed.data.projectName,
      total_amount: parsed.data.totalAmount,
      hour_price: parsed.data.hourPrice,
    })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", error),
    };
  if (!data) return { status: "error", message: "Pricing not found" };

  revalidatePricings();
  return { status: "success", id: data.id };
}

export async function deletePricing(id: string): Promise<PricingActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = pricingIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid pricing" };

  const supabase = await createClient();
  // Its files' rows go with the pricing (cascade); their objects don't.
  const { data: files } = await supabase
    .from("pricing_project_files")
    .select("path")
    .eq("pricing_id", parsedId.data)
    .eq("user_id", user.id);

  const { data, error } = await supabase
    .from("pricings")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", error),
    };
  if (!data) return { status: "error", message: "Pricing not found" };

  if (files && files.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(PRICING_FILES_BUCKET)
      .remove(files.map((f) => f.path));
    if (removeError) console.error("[actions.pricings.files]", removeError);
  }

  revalidatePricings();
  return { status: "success", id: data.id };
}
