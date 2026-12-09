"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants/routes";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/lib/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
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

async function syncProfile(
  id: string,
  { fullName, email }: { fullName: string; email: string },
): Promise<ActionResult> {
  // Session client on purpose: RLS re-checks that the caller is an admin.
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, email })
    .eq("id", id);

  if (error) return internalError("users.syncProfile", error);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}

export async function createUser(
  input: CreateUserInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(createUserSchema, input, "Invalid user data");
  if (!parsed.ok) return parsed.result;

  const { fullName, email, password } = parsed.data;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error) return authError("users.create", error);
  if (!data.user) return actionError("User was not created");

  // The handle_new_user trigger already inserted full_name/email from
  // user_metadata; only promote the role. Portal-invited accounts are admins,
  // and `role` is writable by service_role only.
  const { error: roleError } = await admin
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", data.user.id);
  if (roleError) return internalError("users.create.role", roleError);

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

  return syncProfile(id, { fullName, email });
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

  const { error } = await createAdminClient().auth.admin.deleteUser(
    parsed.data.id,
  );
  if (error) return authError("users.delete", error);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}
