"use server";

import { revalidatePath } from "next/cache";

import {
  INSPIRATION_IMAGES_BUCKET,
  INSPIRATION_IMAGES_FOLDER,
} from "@/constants/inspiration-images";
import { publicPath } from "@/constants/routes";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  inspirationImageIdSchema,
  inspirationImageSchema,
  inspirationImagesBatchSchema,
  inspirationImageUploadExtSchema,
  type InspirationImageInput,
  type InspirationImagesBatchInput,
} from "@/validations/inspiration-image";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const NOT_FOUND = "That image no longer exists";
const UPLOAD_MISSING = "The image upload was not found. Please upload it again";

/** The object must already be uploaded to the bucket. */
async function imageExists(supabase: Supabase, path: string) {
  const { data } = await supabase.storage
    .from(INSPIRATION_IMAGES_BUCKET)
    .exists(path);
  return data === true;
}

async function removeImage(supabase: Supabase, path: string) {
  const { error } = await supabase.storage
    .from(INSPIRATION_IMAGES_BUCKET)
    .remove([path]);
  if (error) console.error("[inspiration-images.remove]", error);
}

async function removeImages(supabase: Supabase, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase.storage
    .from(INSPIRATION_IMAGES_BUCKET)
    .remove(paths);
  if (error) console.error("[inspiration-images.remove]", error);
}

function revalidateMedia() {
  revalidatePath(publicPath("media/images"));
  revalidatePath(publicPath("media"));
}

/**
 * One-time signed upload URL for a new (already optimized) image. Auth
 * cookies are httpOnly, so the server mints the URL as the signed-in admin
 * (storage RLS: admins only) and the browser uploads straight to Storage.
 */
export async function createInspirationImageUpload(
  ext: string,
): Promise<
  | { status: "success"; path: string; signedUrl: string }
  | { status: "error" | "validation_error"; message: string }
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(
    inspirationImageUploadExtSchema,
    ext,
    "Unsupported image type",
  );
  if (!parsed.ok) return parsed.result;

  const path = `${INSPIRATION_IMAGES_FOLDER}/${crypto.randomUUID()}.${parsed.data}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(INSPIRATION_IMAGES_BUCKET)
    .createSignedUploadUrl(path);

  if (error || !data) {
    return internalError(
      "inspiration-images.upload-url",
      error,
      "Image upload is not allowed",
    );
  }
  return { status: "success", path: data.path, signedUrl: data.signedUrl };
}

export async function createInspirationImage(
  input: InspirationImageInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(inspirationImageSchema, input, "Invalid image");
  if (!parsed.ok) return parsed.result;
  const { category, orientation, imagePath } = parsed.data;

  const supabase = await createClient();
  if (!(await imageExists(supabase, imagePath))) {
    return actionError(UPLOAD_MISSING);
  }

  const { error } = await supabase.from("inspiration_images").insert({
    category,
    orientation,
    image_path: imagePath,
    created_by: auth.user.id,
  });

  if (error) {
    // Nothing references the upload now; don't leave it in the bucket.
    await removeImage(supabase, imagePath);
    return internalError("inspiration-images.create", error);
  }
  revalidateMedia();
  return { status: "success" };
}

/**
 * Saves several uploaded images at once, all with the same category and
 * orientation: one row per image, in a single insert (all or nothing; the
 * row-limit trigger counts rows added earlier in the same insert). Every
 * file must already be uploaded; on any failure the uploads are removed so
 * nothing is left unreferenced in the bucket.
 */
export async function createInspirationImages(
  input: InspirationImagesBatchInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(
    inspirationImagesBatchSchema,
    input,
    "Invalid images",
  );
  if (!parsed.ok) return parsed.result;
  const { category, orientation, imagePaths } = parsed.data;

  const supabase = await createClient();
  const found = await Promise.all(
    imagePaths.map((path) => imageExists(supabase, path)),
  );
  if (found.some((ok) => !ok)) {
    await removeImages(
      supabase,
      imagePaths.filter((_, i) => found[i]),
    );
    return actionError(UPLOAD_MISSING);
  }

  const { error } = await supabase.from("inspiration_images").insert(
    imagePaths.map((path) => ({
      category,
      orientation,
      image_path: path,
      created_by: auth.user.id,
    })),
  );

  if (error) {
    await removeImages(supabase, imagePaths);
    return internalError("inspiration-images.create-many", error);
  }
  revalidateMedia();
  return { status: "success" };
}

export async function updateInspirationImage(
  id: string,
  input: InspirationImageInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(inspirationImageIdSchema, id, "Invalid image");
  if (!parsedId.ok) return parsedId.result;
  const parsed = parseInput(inspirationImageSchema, input, "Invalid image");
  if (!parsed.ok) return parsed.result;
  const { category, orientation, imagePath } = parsed.data;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("inspiration_images")
    .select("image_path")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (readError) return internalError("inspiration-images.update", readError);
  if (!current) return actionError(NOT_FOUND);

  const imageChanged = current.image_path !== imagePath;
  if (imageChanged && !(await imageExists(supabase, imagePath))) {
    return actionError(UPLOAD_MISSING);
  }

  const { data, error } = await supabase
    .from("inspiration_images")
    .update({ category, orientation, image_path: imagePath })
    .eq("id", parsedId.data)
    .select("id");

  if (error || !data?.length) {
    if (imageChanged) await removeImage(supabase, imagePath);
    return error
      ? internalError("inspiration-images.update", error)
      : actionError(NOT_FOUND);
  }
  // The replaced file is no longer used by any row.
  if (imageChanged) await removeImage(supabase, current.image_path);
  revalidateMedia();
  return { status: "success" };
}

export async function deleteInspirationImage(
  id: string,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(inspirationImageIdSchema, id, "Invalid image");
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inspiration_images")
    .delete()
    .eq("id", parsedId.data)
    .select("image_path");

  if (error) return internalError("inspiration-images.delete", error);
  const row = data?.[0];
  if (!row) return actionError(NOT_FOUND);

  await removeImage(supabase, row.image_path);
  revalidateMedia();
  return { status: "success" };
}

/** Removes an upload the form never saved (e.g. the save failed). */
export async function discardInspirationImageUpload(
  path: string,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(
    inspirationImageSchema.shape.imagePath,
    path,
    "Invalid image",
  );
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { count, error } = await supabase
    .from("inspiration_images")
    .select("id", { count: "exact", head: true })
    .eq("image_path", parsed.data);
  if (error) return internalError("inspiration-images.discard", error);
  // Never delete a file a saved image still uses.
  if ((count ?? 0) === 0) await removeImage(supabase, parsed.data);
  return { status: "success" };
}
