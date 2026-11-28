"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import { ROUTES } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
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

export type UserActionResult =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

async function requireAuthUser() {
  const user = await getAuthUser();
  if (!user) {
    return { status: "error" as const, message: "You must be signed in" };
  }
  return { status: "ok" as const, user };
}

export async function createUser(
  input: CreateUserInput,
): Promise<UserActionResult> {
  const auth = await requireAuthUser();
  if (auth.status !== "ok") return auth;

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid user data",
    };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  if (!data.user) {
    return { status: "error", message: "User was not created" };
  }

  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      email: parsed.data.email,
    })
    .eq("id", data.user.id);

  if (profileError) {
    return { status: "error", message: profileError.message };
  }

  revalidatePath(ROUTES.users);
  return { status: "success" };
}

export async function updateUser(
  input: UpdateUserInput,
): Promise<UserActionResult> {
  const auth = await requireAuthUser();
  if (auth.status !== "ok") return auth;

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid user data",
    };
  }

  const admin = createAdminClient();
  const password =
    parsed.data.password && parsed.data.password.length > 0
      ? parsed.data.password
      : undefined;

  const { error: authError } = await admin.auth.admin.updateUserById(
    parsed.data.id,
    {
      email: parsed.data.email,
      ...(password ? { password } : {}),
      user_metadata: { full_name: parsed.data.fullName },
    },
  );

  if (authError) {
    return { status: "error", message: authError.message };
  }

  const supabase = await createClient();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      email: parsed.data.email,
    })
    .eq("id", parsed.data.id);

  return match({ profileError })
    .with({ profileError: P.not(P.nullish) }, ({ profileError: err }) => ({
      status: "error" as const,
      message: err.message,
    }))
    .otherwise(() => {
      revalidatePath(ROUTES.users);
      return { status: "success" as const };
    });
}

export async function deleteUser(
  input: DeleteUserInput,
): Promise<UserActionResult> {
  const auth = await requireAuthUser();
  if (auth.status !== "ok") return auth;

  const parsed = deleteUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Invalid user id",
    };
  }

  if (parsed.data.id === auth.user.id) {
    return {
      status: "error",
      message: "You cannot delete your own account",
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(parsed.data.id);

  return match({ error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => ({
      status: "error" as const,
      message: err.message,
    }))
    .otherwise(() => {
      revalidatePath(ROUTES.users);
      return { status: "success" as const };
    });
}
