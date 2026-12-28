"use server";

import { revalidatePath } from "next/cache";

import {
  PRICING_COVER_EXTS,
  PRICING_COVER_LIMITS,
  PRICING_COVERS_FOLDER,
  type PricingCoverExt,
} from "@/constants/pricing-covers";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { freelanceProjectPath, publicPath } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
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
  pricingWithProjectSchema,
  type PricingFormInput,
} from "@/validations/my-pricing";

export type PricingActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

const PROJECT_REQUIRED = "Pick the project this pricing is for";

/**
 * Database errors about the pricing's project, in plain words: 23503 = the
 * project was deleted meanwhile; 23502 = the pricings_check_freelance_project
 * trigger (no project on a new or connected pricing).
 */
function saveError(error: { code?: string }): PricingActionResult {
  if (error.code === "23503") {
    return {
      status: "validation_error",
      message: "That project no longer exists. Pick another one.",
    };
  }
  if (error.code === "23502") {
    return { status: "validation_error", message: PROJECT_REQUIRED };
  }
  return internalError("actions.pricings", error);
}

function revalidatePricings() {
  revalidatePath(publicPath("pricings"));
  // Project details pages show their pricing.
  revalidatePath(freelanceProjectPath("[projectId]"), "page");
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

  // Every new pricing is for a freelance project.
  const parsed = pricingWithProjectSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const cover = await checkCover(supabase, COVERS, user.id, coverImage);
  if (!cover.ok) return cover.result;

  // The pricing cap is enforced by the pricings_enforce_limit trigger
  // (error 54000, whose message internalError passes through).
  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("pricings")
    .insert({
      project_name: parsed.data.projectName,
      total_amount: parsed.data.totalAmount,
      hour_price: parsed.data.hourPrice,
      cover_image: cover.path,
      freelance_project_id: parsed.data.freelanceProjectId,
    })
    .select("id")
    .single();
  if (error) return saveError(error);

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
    .select("cover_image, freelance_project_id")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (currentError) return internalError("actions.pricings", currentError);
  if (!current) return { status: "error", message: "Pricing not found" };
  // Older pricings may stay unconnected; a connected one can only move to
  // another project.
  if (current.freelance_project_id && !parsed.data.freelanceProjectId) {
    return { status: "validation_error", message: PROJECT_REQUIRED };
  }

  const cover = await checkCover(supabase, COVERS, user.id, coverImage);
  if (!cover.ok) return cover.result;

  // Applies only if the cover is still the one read above: a concurrent save
  // that changed it first must not have its new file deleted below.
  const update = supabase
    .from("pricings")
    .update({
      project_name: parsed.data.projectName,
      total_amount: parsed.data.totalAmount,
      hour_price: parsed.data.hourPrice,
      cover_image: cover.path,
      freelance_project_id: parsed.data.freelanceProjectId,
    })
    .eq("id", parsedId.data)
    .eq("user_id", user.id);
  const { data, error } = await (
    current.cover_image === null
      ? update.is("cover_image", null)
      : update.eq("cover_image", current.cover_image)
  )
    .select("id")
    .maybeSingle();
  if (error) return saveError(error);
  if (!data) return { status: "error", message: STALE_MESSAGE };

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

  const parsedId = pricingIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid pricing" };

  const supabase = await createClient();
  // One transaction (RPC): deletes the pricing and its files' rows and
  // returns every path they used, so no file row disappears without its
  // object being removed below (the owner check is inside the function).
  const { data: rows, error } = await supabase.rpc("delete_pricing", {
    p_id: parsedId.data,
  });
  if (error) return internalError("actions.pricings", error);
  const deleted = rows?.[0];
  if (!deleted) return { status: "error", message: "Pricing not found" };
  const cover = deleted.deleted_cover;

  const objects = [
    ...(deleted.deleted_paths ?? []),
    ...(cover ? [cover, coverThumbPath(cover)] : []),
  ];
  if (cover) {
    forgetSignedPaths(PRICING_FILES_BUCKET, [cover, coverThumbPath(cover)]);
  }
  if (objects.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(PRICING_FILES_BUCKET)
      .remove(objects);
    if (removeError) console.error("[actions.pricings.files]", removeError);
  }

  revalidatePricings();
  return { status: "success", id: parsedId.data };
}
