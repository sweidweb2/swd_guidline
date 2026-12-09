"use server";

import { updateTag } from "next/cache";

import { INSPIRATIONS_TAG } from "@/data/inspirations";
import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  type ActionResult,
} from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import {
  createInspirationSchema,
  type CreateInspirationInput,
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
