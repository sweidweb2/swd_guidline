"use server";

import { revalidatePath } from "next/cache";

import { PRICING_COVERS_FOLDER } from "@/constants/pricing-covers";
import {
  PRICING_FILES_BUCKET,
  PRICING_FILES_FOLDER,
} from "@/constants/pricing-files";
import {
  RESEARCH_DOCUMENTS_BUCKET,
  RESEARCH_DOCUMENTS_FOLDER,
} from "@/constants/research-documents";
import {
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_IMAGES_FOLDER,
} from "@/constants/researches";
import { ROUTES } from "@/constants/routes";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/actions/_shared";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createUserSchema,
  deleteUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type DeleteUserInput,
  type UpdateUserInput,
} from "@/validations/user";

/** Auth error codes whose meaning is safe and useful to show the admin. */
const FRIENDLY_AUTH_ERRORS: Record<string, string> = {
  email_exists: "A user with that email already exists",
  user_already_exists: "A user with that email already exists",
  weak_password: "That password is too weak",
  user_not_found: "That user no longer exists",
};

function authError(context: string, error: { code?: string }): ActionResult {
  const friendly = error.code ? FRIENDLY_AUTH_ERRORS[error.code] : undefined;
  return friendly ? actionError(friendly) : internalError(context, error);
}

// `profiles` is a read model of auth.users kept in sync by DB triggers
// (see 20261209130000_profiles_read_model.sql), so every action below is a
// single atomic Auth Admin call — no second write that could drift. (Delete
// then also removes the user's Storage files, which no row uses any more.)

export async function createUser(
  input: CreateUserInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(createUserSchema, input, "Invalid user data");
  if (!parsed.ok) return parsed.result;

  const { fullName, email, password } = parsed.data;
  const { error } = await createAdminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    // Portal-invited accounts are admins. app_metadata is service_role-only.
    app_metadata: { role: "admin" },
  });

  if (error) return authError("users.create", error);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}

export async function updateUser(
  input: UpdateUserInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(updateUserSchema, input, "Invalid user data");
  if (!parsed.ok) return parsed.result;

  const { id, fullName, email, password } = parsed.data;
  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    email,
    ...(password ? { password } : {}),
    user_metadata: { full_name: fullName },
  });

  if (error) return authError("users.update", error);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}

export async function deleteUser(
  input: DeleteUserInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(deleteUserSchema, input, "Invalid user id");
  if (!parsed.ok) return parsed.result;

  if (parsed.data.id === auth.user.id) {
    return actionError("You cannot delete your own account");
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(parsed.data.id);
  if (error) return authError("users.delete", error);

  // Their pricings, pricing files and researches were deleted with them (on
  // delete cascade); remove the Storage files those rows pointed at.
  await removeUserFiles(admin, parsed.data.id);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}

type AdminClient = ReturnType<typeof createAdminClient>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Storage folders that hold one user's files (keyed by their id). */
const USER_FOLDERS = [
  { bucket: PRICING_FILES_BUCKET, folder: PRICING_FILES_FOLDER },
  { bucket: PRICING_FILES_BUCKET, folder: PRICING_COVERS_FOLDER },
  { bucket: RESEARCH_IMAGES_BUCKET, folder: RESEARCH_IMAGES_FOLDER },
  { bucket: RESEARCH_DOCUMENTS_BUCKET, folder: RESEARCH_DOCUMENTS_FOLDER },
] as const;

/** Every object path under `prefix` (folders are walked, pages followed). */
async function listObjects(
  admin: AdminClient,
  bucket: string,
  prefix: string,
): Promise<string[]> {
  const paths: string[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin.storage
      .from(bucket)
      .list(prefix, { limit: pageSize, offset });
    if (error) throw error;
    for (const item of data ?? []) {
      const path = `${prefix}/${item.name}`;
      // Folders have no id: walk into them.
      if (item.id) paths.push(path);
      else paths.push(...(await listObjects(admin, bucket, path)));
    }
    if (!data || data.length < pageSize) return paths;
  }
}

/**
 * Best effort: removes a deleted user's files. Only paths inside their own
 * folders (<folder>/<user id>/…) are touched; failures are logged.
 */
async function removeUserFiles(admin: AdminClient, userId: string) {
  if (!UUID_RE.test(userId)) return;
  for (const { bucket, folder } of USER_FOLDERS) {
    const prefix = `${folder}/${userId}`;
    try {
      const paths = (await listObjects(admin, bucket, prefix)).filter((p) =>
        p.startsWith(`${prefix}/`),
      );
      for (let i = 0; i < paths.length; i += 100) {
        const { error } = await admin.storage
          .from(bucket)
          .remove(paths.slice(i, i + 100));
        if (error) throw error;
      }
    } catch (error) {
      console.error("[users.delete.files]", bucket, prefix, error);
    }
  }
}
