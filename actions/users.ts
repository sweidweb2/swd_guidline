"use server";

import { revalidatePath } from "next/cache";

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
// single atomic Auth Admin call — no second write that could drift.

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

  const { error } = await createAdminClient().auth.admin.deleteUser(
    parsed.data.id,
  );
  if (error) return authError("users.delete", error);

  revalidatePath(ROUTES.users);
  return { status: "success" };
}
