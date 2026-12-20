"use server";

import { revalidatePath } from "next/cache";

import {
  fileExtension,
  isPricingFileExt,
  PRICING_FILE_LIMITS,
  PRICING_FILE_TYPES,
  PRICING_FILE_URL_TTL_SECONDS,
  PRICING_FILES_BUCKET,
  PRICING_FILES_FOLDER,
} from "@/constants/pricing-files";
import { pricingPath } from "@/constants/routes";
import {
  internalError,
  isDbRejection,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  pricingFileIdSchema,
  pricingFileNameSchema,
  pricingFileUploadSchema,
  type PricingFileUploadInput,
} from "@/validations/pricing-file";
import { pricingIdSchema } from "@/validations/my-pricing";

type Failure =
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Path a new upload must have: pricings/<user>/<pricing>/<uuid>.<ext>. */
function isUploadPath(path: string, userId: string, pricingId: string) {
  const prefix = `${PRICING_FILES_FOLDER}/${userId}/${pricingId}/`;
  if (!path.startsWith(prefix)) return false;
  return /^[0-9a-f-]{36}\.[a-z0-9]{2,5}$/.test(path.slice(prefix.length));
}

async function removeObject(supabase: Supabase, path: string) {
  const { error } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .remove([path]);
  if (error) console.error("[actions.pricing-files.remove]", error);
}

/**
 * Step 1 of an upload: checks the file and the pricing, then returns a
 * one-time signed upload URL. The browser uploads straight to Storage with it
 * (so it can show progress) and then calls `confirmPricingFileUpload`.
 */
export async function createPricingFileUpload(
  input: PricingFileUploadInput,
): Promise<
  | {
      status: "success";
      path: string;
      token: string;
      contentType: string;
    }
  | Failure
> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = pricingFileUploadSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error, "Invalid file");
  const { pricingId, name } = parsed.data;
  const ext = fileExtension(name);
  if (!isPricingFileExt(ext)) {
    return { status: "validation_error", message: "File type not allowed" };
  }

  const supabase = await createClient();
  // RLS: only the owner sees the pricing.
  const [{ data: pricing, error }, { count }] = await Promise.all([
    supabase
      .from("pricings")
      .select("id")
      .eq("id", pricingId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("pricing_project_files")
      .select("id", { count: "exact", head: true })
      .eq("pricing_id", pricingId)
      .eq("user_id", user.id),
  ]);
  if (error) {
    return internalError("actions.pricing-files.prepare", error);
  }
  if (!pricing) return { status: "error", message: "Pricing not found" };
  if ((count ?? 0) >= PRICING_FILE_LIMITS.maxFiles) {
    return {
      status: "error",
      message: `A pricing can have at most ${PRICING_FILE_LIMITS.maxFiles} files`,
    };
  }

  const path = `${PRICING_FILES_FOLDER}/${user.id}/${pricingId}/${crypto.randomUUID()}.${ext}`;
  const { data, error: signError } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .createSignedUploadUrl(path);
  if (signError || !data) {
    console.error("[actions.pricing-files.sign]", signError);
    return { status: "error", message: "Upload is not allowed" };
  }
  return {
    status: "success",
    path: data.path,
    token: data.token,
    contentType: PRICING_FILE_TYPES[ext],
  };
}

/**
 * Step 2: the object is in Storage — save its row. The size comes from
 * Storage, not the browser. When the database refuses the row, the object
 * is removed again.
 */
export async function confirmPricingFileUpload(input: {
  pricingId: string;
  path: string;
  name: string;
}): Promise<{ status: "success"; id: string } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const pricingId = pricingIdSchema.safeParse(input.pricingId);
  const name = pricingFileNameSchema.safeParse(input.name);
  if (!pricingId.success)
    return { status: "error", message: "Invalid pricing" };
  if (!name.success) return validationError(name.error, "Invalid file name");
  if (
    typeof input.path !== "string" ||
    !isUploadPath(input.path, user.id, pricingId.data)
  ) {
    return { status: "error", message: "Invalid upload" };
  }
  const { path } = input;

  const supabase = await createClient();
  const { data: info, error: infoError } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .info(path);
  const size = Number(info?.size ?? 0);
  if (infoError || !info) {
    return { status: "error", message: "The upload was not found" };
  }
  if (size <= 0 || size > PRICING_FILE_LIMITS.maxBytes) {
    await removeObject(supabase, path);
    return { status: "error", message: "The uploaded file is not allowed" };
  }

  const { data, error } = await supabase
    .from("pricing_project_files")
    .insert({ pricing_id: pricingId.data, name: name.data, path, size })
    .select("id")
    .single();
  if (error) {
    // Refused by the database: no row uses the object, remove it. Any other
    // failure (network, timeout) may have committed: keep it; the uploader's
    // discard checks for a row before deleting.
    if (isDbRejection(error)) await removeObject(supabase, path);
    return internalError("actions.pricing-files.confirm", error);
  }

  revalidatePath(pricingPath(pricingId.data));
  return { status: "success", id: data.id };
}

/** Removes an upload whose confirm never happened (cancelled / failed). */
export async function discardPricingFileUpload(input: {
  pricingId: string;
  path: string;
}): Promise<void> {
  const auth = await requireAdminUser();
  if (!auth.ok) return;
  const { user } = auth;
  const pricingId = pricingIdSchema.safeParse(input.pricingId);
  if (!pricingId.success) return;
  if (!isUploadPath(input.path, user.id, pricingId.data)) return;

  const supabase = await createClient();
  // Never delete a file that has a row.
  const { data } = await supabase
    .from("pricing_project_files")
    .select("id")
    .eq("path", input.path)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) await removeObject(supabase, input.path);
}

export async function renamePricingFile(
  id: string,
  name: string,
): Promise<{ status: "success" } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = pricingFileIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid file" };
  const parsedName = pricingFileNameSchema.safeParse(name);
  if (!parsedName.success)
    return validationError(parsedName.error, "Invalid file name");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing_project_files")
    .update({ name: parsedName.data })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("pricing_id")
    .maybeSingle();
  if (error) {
    return internalError("actions.pricing-files.rename", error);
  }
  if (!data) return { status: "error", message: "File not found" };

  revalidatePath(pricingPath(data.pricing_id));
  return { status: "success" };
}

export async function deletePricingFile(
  id: string,
): Promise<{ status: "success" } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = pricingFileIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid file" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing_project_files")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("pricing_id, path")
    .maybeSingle();
  if (error) {
    return internalError("actions.pricing-files.delete", error);
  }
  if (!data) return { status: "error", message: "File not found" };

  await removeObject(supabase, data.path);
  revalidatePath(pricingPath(data.pricing_id));
  return { status: "success" };
}

/** Short-lived download link (the bucket is private). */
export async function getPricingFileUrl(
  id: string,
  mode: "open" | "download",
): Promise<{ status: "success"; url: string } | Failure> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = pricingFileIdSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Invalid file" };

  const supabase = await createClient();
  const { data: file, error } = await supabase
    .from("pricing_project_files")
    .select("name, path")
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    return internalError("actions.pricing-files.url", error);
  }
  if (!file) return { status: "error", message: "File not found" };

  const { data, error: signError } = await supabase.storage
    .from(PRICING_FILES_BUCKET)
    .createSignedUrl(
      file.path,
      PRICING_FILE_URL_TTL_SECONDS,
      mode === "download" ? { download: file.name } : undefined,
    );
  if (signError || !data) {
    console.error("[actions.pricing-files.sign-url]", signError);
    return { status: "error", message: "The file could not be opened" };
  }
  return { status: "success", url: data.signedUrl };
}
