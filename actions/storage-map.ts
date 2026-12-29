"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants/routes";
import { DOCUMENTS_BUCKET } from "@/constants/documents";
import { INSPIRATION_IMAGES_BUCKET } from "@/constants/inspiration-images";
import { PRICING_COVERS_FOLDER } from "@/constants/pricing-covers";
import { PROJECT_IMAGES_BUCKET } from "@/constants/projects";
import {
  STORAGE_DELETE_MIN_AGE_MS,
  type StorageTrackedBucket,
} from "@/constants/storage-map";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/actions/_shared";
import { RESEARCH_DOCUMENTS_BUCKET } from "@/constants/research-documents";
import { RESEARCH_IMAGES_BUCKET } from "@/constants/researches";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  deleteStorageFileSchema,
  type DeleteStorageFileInput,
} from "@/validations/storage-map";

type AdminClient = ReturnType<typeof createAdminClient>;

/** The row that points at a file, per bucket (same columns as the RPC). */
function findReference(
  admin: AdminClient,
  bucketId: StorageTrackedBucket,
  path: string,
) {
  if (bucketId === PROJECT_IMAGES_BUCKET) {
    return admin
      .from("projects")
      .select("id")
      .eq("image_path", path)
      .limit(1)
      .maybeSingle();
  }
  if (bucketId === INSPIRATION_IMAGES_BUCKET) {
    return admin
      .from("inspiration_images")
      .select("id")
      .eq("image_path", path)
      .limit(1)
      .maybeSingle();
  }
  if (bucketId === DOCUMENTS_BUCKET) {
    return admin
      .from("documents_resources")
      .select("id")
      .eq("path", path)
      .limit(1)
      .maybeSingle();
  }
  if (bucketId === RESEARCH_DOCUMENTS_BUCKET) {
    return admin
      .from("research_documents")
      .select("id")
      .eq("path", path)
      .limit(1)
      .maybeSingle();
  }
  if (bucketId === RESEARCH_IMAGES_BUCKET) {
    return admin
      .from("researches")
      .select("id")
      .eq("image_path", path)
      .limit(1)
      .maybeSingle();
  }
  // pricing-files holds pricing files and pricing covers.
  return path.startsWith(`${PRICING_COVERS_FOLDER}/`)
    ? admin
        .from("pricings")
        .select("id")
        .eq("cover_image", path)
        .limit(1)
        .maybeSingle()
    : admin
        .from("pricing_project_files")
        .select("id")
        .eq("path", path)
        .limit(1)
        .maybeSingle();
}

/**
 * Deletes an unused file (one no database row points at) from Storage.
 * Admins only. Uses the service role because pricing files sit in their
 * owners' private folders. Re-checks on the server that nothing uses the
 * file and that it isn't a fresh upload still being saved.
 */
export async function deleteUnusedStorageFile(
  input: DeleteStorageFileInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(deleteStorageFileSchema, input, "Invalid file");
  if (!parsed.ok) return parsed.result;
  const { bucketId, path } = parsed.data;

  const admin = createAdminClient();
  const { data: row, error: refError } = await findReference(
    admin,
    bucketId,
    path,
  );
  if (refError) return internalError("actions.storage-map.ref", refError);
  if (row) return actionError("This file is in use — it can't be deleted here");

  const bucket = admin.storage.from(bucketId);
  const { data: info, error: infoError } = await bucket.info(path);
  if (infoError || !info) return actionError("File not found");

  const created = Date.parse(
    String(
      (info as { createdAt?: string; lastModified?: string }).createdAt ??
        (info as { lastModified?: string }).lastModified ??
        "",
    ),
  );
  if (
    Number.isFinite(created) &&
    Date.now() - created < STORAGE_DELETE_MIN_AGE_MS
  ) {
    return actionError(
      "This file was just uploaded — try again in a few minutes",
    );
  }

  const { error: removeError } = await bucket.remove([path]);
  if (removeError) {
    return internalError("actions.storage-map.remove", removeError);
  }

  revalidatePath(ROUTES.storageMap);
  return { status: "success" };
}
