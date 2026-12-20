"use server";

import { revalidatePath } from "next/cache";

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
  illustrationIdSchema,
  illustrationSchema,
  type IllustrationInput,
} from "@/validations/illustration";

const NOT_FOUND = "That illustration no longer exists";

function revalidateMedia() {
  revalidatePath(publicPath("media/illustrations"));
  revalidatePath(publicPath("media"));
}

export async function createIllustration(
  input: IllustrationInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(illustrationSchema, input, "Invalid illustration");
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { error } = await supabase
    .from("illustrations")
    .insert({ ...parsed.data, created_by: auth.user.id });

  if (error) return internalError("illustrations.create", error);
  revalidateMedia();
  return { status: "success" };
}

export async function updateIllustration(
  id: string,
  input: IllustrationInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(illustrationIdSchema, id, "Invalid illustration");
  if (!parsedId.ok) return parsedId.result;
  const parsed = parseInput(illustrationSchema, input, "Invalid illustration");
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("illustrations")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .select("id");

  if (error) return internalError("illustrations.update", error);
  // RLS filters rows silently, so "no row updated" is the not-found case.
  if (!data?.length) return actionError(NOT_FOUND);
  revalidateMedia();
  return { status: "success" };
}

export async function deleteIllustration(id: string): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(illustrationIdSchema, id, "Invalid illustration");
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("illustrations")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return internalError("illustrations.delete", error);
  if (!data?.length) return actionError(NOT_FOUND);
  revalidateMedia();
  return { status: "success" };
}
