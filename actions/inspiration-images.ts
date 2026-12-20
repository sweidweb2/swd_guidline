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
  isDbRejection,
  parseInput,
  requireAdminUser,
  STALE_MESSAGE,
  type ActionResult,
} from "@/actions/_shared";
import {
  existingObjects,
  objectExists,
  removeObjects,
  type Supabase,
} from "@/lib/storage/objects";
import { createClient } from "@/lib/supabase/server";
import {
  inspirationImageIdSchema,
  inspirationImageSchema,
  inspirationImagesBatchSchema,
  inspirationImageUploadExtSchema,
  type InspirationImageInput,
  type InspirationImagesBatchInput,
} from "@/validations/inspiration-image";

const NOT_FOUND = "That image no longer exists";
const UPLOAD_MISSING = "The image upload was not found. Please upload it again";

/** The object must already be uploaded to the bucket. */
function imageExists(supabase: Supabase, path: string) {
  return objectExists(supabase, INSPIRATION_IMAGES_BUCKET, path);
}

function removeImages(supabase: Supabase, paths: string[]) {
  return removeObjects(
    supabase,
    INSPIRATION_IMAGES_BUCKET,
    paths,
    "inspiration-images.remove",
  );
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
    // Refused by the database: nothing references the upload, so don't
    // leave it in the bucket. Any other failure (network, timeout) may have
    // committed: keep the file; the form's discard checks before deleting.
    if (isDbRejection(error)) await removeImages(supabase, [imagePath]);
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
  const found = await existingObjects(
    supabase,
    INSPIRATION_IMAGES_BUCKET,
    imagePaths,
  );
  if (imagePaths.some((path) => !found.has(path))) {
    await removeImages(
      supabase,
      imagePaths.filter((path) => found.has(path)),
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
    // Only when the insert surely rolled back (see createInspirationImage).
    if (isDbRejection(error)) await removeImages(supabase, imagePaths);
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

  // Applies only if the row still has the image read above: a concurrent
  // save that swapped it first must not have its new file deleted below.
  const { data, error } = await supabase
    .from("inspiration_images")
    .update({ category, orientation, image_path: imagePath })
    .eq("id", parsedId.data)
    .eq("image_path", current.image_path)
    .select("id");

  if (error) {
    // Only a refused update surely left the new upload unused.
    if (imageChanged && isDbRejection(error)) {
      await removeImages(supabase, [imagePath]);
    }
    return internalError("inspiration-images.update", error);
  }
  if (!data?.length) {
    // Nothing was written, so the new upload is unused.
    if (imageChanged) await removeImages(supabase, [imagePath]);
    const { count } = await supabase
      .from("inspiration_images")
      .select("id", { count: "exact", head: true })
      .eq("id", parsedId.data);
    return actionError((count ?? 0) > 0 ? STALE_MESSAGE : NOT_FOUND);
  }
  // The replaced file is no longer used by any row.
  if (imageChanged) await removeImages(supabase, [current.image_path]);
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

  await removeImages(supabase, [row.image_path]);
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
  if ((count ?? 0) === 0) await removeImages(supabase, [parsed.data]);
  return { status: "success" };
}
