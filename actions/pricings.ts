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
import { getAuthUser } from "@/data/auth";
import { dbErrorMessage, validationError } from "@/lib/actions";
import { coverThumbPath } from "@/lib/storage/cover-thumbs";
import { forgetSignedPaths } from "@/lib/storage/signed-urls";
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

type Failure = Exclude<PricingActionResult, { status: "success" }>;

const SIGNED_OUT: Failure = {
  status: "error",
  message: "You must be signed in",
};

function revalidatePricings() {
  revalidatePath(publicPath("pricings"));
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

const COVER_TYPES = new Set(["image/webp", "image/jpeg"]);

/** A cover and its card thumbnail (when it has one). */
function coverObjects(path: string): string[] {
  return [path, coverThumbPath(path)];
}

async function removeCover(supabase: Supabase, path: string) {
  const paths = coverObjects(path);
  forgetSignedPaths(PRICING_FILES_BUCKET, paths);
  const { error } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .remove(paths);
  if (error) console.error("[actions.pricings.cover.remove]", error);
}

/**
 * Checks a cover path before saving it: the user's own covers folder, the
 * object really exists, and it's a small webp/jpg (the browser optimizes it,
 * but nothing from the browser is trusted).
 */
async function checkCover(
  supabase: Supabase,
  userId: string,
  cover: unknown,
): Promise<{ ok: true; path: string | null } | { ok: false; result: Failure }> {
  if (cover === null || cover === undefined) return { ok: true, path: null };
  if (!isOwnCoverPath(cover, userId)) {
    return {
      ok: false,
      result: { status: "error", message: "Invalid cover image" },
    };
  }
  const path = cover as string;
  const { data, error } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .info(path);
  if (error || !data) {
    return {
      ok: false,
      result: { status: "error", message: "The cover image was not found" },
    };
  }
  const size = Number(data.size ?? 0);
  const type = String(data.contentType ?? "");
  if (
    size <= 0 ||
    size > PRICING_COVER_LIMITS.uploadMaxBytes ||
    !COVER_TYPES.has(type)
  ) {
    await removeCover(supabase, path);
    return {
      ok: false,
      result: { status: "error", message: "The cover image is not allowed" },
    };
  }
  return { ok: true, path };
}

/**
 * Step 1 of a cover upload: one-time signed URLs for
 * covers/<user>/<uuid>.<ext> and its card thumbnail next to it. The browser
 * optimizes the image, uploads both, then saves the pricing with the
 * returned path.
 */
export async function createPricingCoverUpload(ext: PricingCoverExt): Promise<
  | {
      status: "success";
      path: string;
      token: string;
      thumbPath: string;
      thumbToken: string;
    }
  | Failure
> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;
  if (!(PRICING_COVER_EXTS as readonly string[]).includes(ext)) {
    return { status: "validation_error", message: "Use a WebP or JPG image" };
  }

  const path = `${PRICING_COVERS_FOLDER}/${user.id}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const bucket = supabase.storage.from(PRICING_FILES_BUCKET);
  const [cover, thumb] = await Promise.all([
    bucket.createSignedUploadUrl(path),
    bucket.createSignedUploadUrl(coverThumbPath(path)),
  ]);
  if (cover.error || !cover.data || thumb.error || !thumb.data) {
    console.error("[actions.pricings.cover.sign]", cover.error ?? thumb.error);
    return { status: "error", message: "Upload is not allowed" };
  }
  return {
    status: "success",
    path: cover.data.path,
    token: cover.data.token,
    thumbPath: thumb.data.path,
    thumbToken: thumb.data.token,
  };
}

/** Removes an uploaded cover that never got saved (save failed). */
export async function discardPricingCover(path: string): Promise<void> {
  const user = await getAuthUser();
  if (!user || !isOwnCoverPath(path, user.id)) return;
  const supabase = await createClient();
  // Never delete a cover a pricing uses.
  const { data } = await supabase
    .from("pricings")
    .select("id")
    .eq("cover_image", path)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) await removeCover(supabase, path);
}

export async function createPricing(
  input: PricingFormInput,
  /** Path from createPricingCoverUpload, or null. */
  coverImage: string | null = null,
): Promise<PricingActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsed = pricingFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const cover = await checkCover(supabase, user.id, coverImage);
  if (!cover.ok) return cover.result;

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
      cover_image: cover.path,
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
  /** The cover to keep or the new one's path; null removes it. */
  coverImage: string | null,
): Promise<PricingActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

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
  if (currentError)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", currentError),
    };
  if (!current) return { status: "error", message: "Pricing not found" };

  const cover = await checkCover(supabase, user.id, coverImage);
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
  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", error),
    };
  if (!data) return { status: "error", message: "Pricing not found" };

  // The old cover was replaced or removed: delete its file.
  if (current.cover_image && current.cover_image !== cover.path) {
    await removeCover(supabase, current.cover_image);
  }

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
    .select("id, cover_image")
    .maybeSingle();
  if (error)
    return {
      status: "error",
      message: dbErrorMessage("actions.pricings", error),
    };
  if (!data) return { status: "error", message: "Pricing not found" };

  const objects = [
    ...(files ?? []).map((f) => f.path),
    ...(data.cover_image ? coverObjects(data.cover_image) : []),
  ];
  if (data.cover_image) {
    forgetSignedPaths(PRICING_FILES_BUCKET, coverObjects(data.cover_image));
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
