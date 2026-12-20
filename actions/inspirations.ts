"use server";

import { updateTag } from "next/cache";

import { INSPIRATIONS_TAG } from "@/constants/inspirations";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  createInspirationSchema,
  setInspirationStarredSchema,
  type CreateInspirationInput,
  type SetInspirationStarredInput,
} from "@/validations/inspiration";

const UNIQUE_VIOLATION = "23505";

export async function createInspiration(
  input: CreateInspirationInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(
    createInspirationSchema,
    input,
    "Invalid inspiration data",
  );
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { error } = await supabase.from("inspirations").insert({
    ...parsed.data,
    created_by: auth.user.id,
  });

  if (error) {
    return error.code === UNIQUE_VIOLATION
      ? actionError("That path is already saved")
      : internalError("inspirations.create", error);
  }

  // The public list is tag-cached (see data/inspirations.ts).
  updateTag(INSPIRATIONS_TAG);
  return { status: "success" };
}

/** Mark / unmark an inspiration as a favorite (admin only). */
export async function setInspirationStarred(
  input: SetInspirationStarredInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(
    setInspirationStarredSchema,
    input,
    "Invalid inspiration",
  );
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inspirations")
    .update({ starred: parsed.data.starred })
    .eq("id", parsed.data.id)
    .select("id");

  if (error) return internalError("inspirations.star", error);
  // RLS filters rows silently, so "no row updated" is the not-found case.
  if (!data?.length) return actionError("That inspiration no longer exists");

  updateTag(INSPIRATIONS_TAG);
  return { status: "success" };
}
