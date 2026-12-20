"use server";

import { revalidatePath } from "next/cache";

import {
  PRICING_COVER_EXTS,
  PRICING_COVER_LIMITS,
  PRICING_COVERS_FOLDER,
  type PricingCoverExt,
} from "@/constants/pricing-covers";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { PRICING_LIMITS } from "@/constants/pricings";
import { publicPath } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { coverThumbPath } from "@/lib/storage/cover-thumbs";
import { forgetSignedPaths } from "@/lib/storage/signed-urls";
import {
  checkCover,
  removeCover,
  signCoverUpload,
  type CoverStore,
} from "@/lib/storage/covers";
import { createClient } from "@/lib/supabase/server";
import {
  isOwnCoverPath,
  pricingFormSchema,
  pricingIdSchema,
  type PricingFormInput,
} from "@/validations/my-pricing";

export type PricingActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

function revalidatePricings() {
  revalidatePath(publicPath("pricings"));
}

const COVERS: CoverStore = {
  bucket: PRICING_FILES_BUCKET,
  folder: PRICING_COVERS_FOLDER,
  maxBytes: PRICING_COVER_LIMITS.uploadMaxBytes,
  exts: PRICING_COVER_EXTS,
  isOwnPath: isOwnCoverPath,
  context: "actions.pricings.cover",
};

/** Step 1 of a cover upload (see signCoverUpload). */
export async function createPricingCoverUpload(ext: PricingCoverExt) {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  return signCoverUpload(COVERS, auth.user.id, ext);
}

/** Removes an uploaded cover that never got saved (save failed). */
export async function discardPricingCover(path: string): Promise<void> {
  const auth = await requireAdminUser();
  if (!auth.ok || !isOwnCoverPath(path, auth.user.id)) return;
  const supabase = await createClient();
  // Never delete a cover a pricing uses.
  const { data } = await supabase
    .from("pricings")
    .select("id")
    .eq("cover_image", path)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (!data) await removeCover(supabase, COVERS, path);
}

export async function createPricing(
  input: PricingFormInput,
  /** Path from createPricingCoverUpload, or null. */
  coverImage: string | null = null,
): Promise<PricingActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = pricingFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const cover = await checkCover(supabase, COVERS, user.id, coverImage);
  if (!cover.ok) return cover.result;

  const { count, error: countError } = await supabase
    .from("pricings")
    .select("id", { count: "exact", head: true });
  if (countError) return internalError("actions.pricings", countError);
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
      cover_image: cover.path,
    })
    .select("id")
    .single();
  if (error) return internalError("actions.pricings", error);

  revalidatePricings();
  return { status: "success", id: data.id };
}

export async function updatePricing(
  id: string,
  input: PricingFormInput,
  /** The cover to keep or the new one's path; null removes it. */
  coverImage: string | null,
): Promise<PricingActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = pricingIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid pricing" };
  const parsed = pricingFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // RLS only lets the owner update; no row back means not found / not yours.
  const supabase = await createClient();
  const { data: current, error: currentError } = await supabase
    .from("pricings")
    .select("cover_image")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (currentError) return internalError("actions.pricings", currentError);
  if (!current) return { status: "error", message: "Pricing not found" };

  const cover = await checkCover(supabase, COVERS, user.id, coverImage);
  if (!cover.ok) return cover.result;

  const { data, error } = await supabase
    .from("pricings")
    .update({
      project_name: parsed.data.projectName,
      total_amount: parsed.data.totalAmount,
      hour_price: parsed.data.hourPrice,
      cover_image: cover.path,
    })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.pricings", error);
  if (!data) return { status: "error", message: "Pricing not found" };

  // The old cover was replaced or removed: delete its file.
  if (current.cover_image && current.cover_image !== cover.path) {
    await removeCover(supabase, COVERS, current.cover_image);
  }

  revalidatePricings();
  return { status: "success", id: data.id };
}

export async function deletePricing(id: string): Promise<PricingActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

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
    .select("id, cover_image")
    .maybeSingle();
  if (error) return internalError("actions.pricings", error);
  if (!data) return { status: "error", message: "Pricing not found" };

  const objects = [
    ...(files ?? []).map((f) => f.path),
    ...(data.cover_image
      ? [data.cover_image, coverThumbPath(data.cover_image)]
      : []),
  ];
  if (data.cover_image) {
    forgetSignedPaths(PRICING_FILES_BUCKET, [
      data.cover_image,
      coverThumbPath(data.cover_image),
    ]);
  }
  if (objects.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(PRICING_FILES_BUCKET)
      .remove(objects);
    if (removeError) console.error("[actions.pricings.files]", removeError);
  }

  revalidatePricings();
  return { status: "success", id: data.id };
}
