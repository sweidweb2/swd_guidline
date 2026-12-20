"use server";

import { revalidatePath } from "next/cache";

import { publicPath } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  promptFormSchema,
  promptIdSchema,
  type PromptFormInput,
} from "@/validations/prompt";
import { updatedAtSchema } from "@/validations/version";

export type PromptActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

const NOT_FOUND: PromptActionResult = {
  status: "error",
  message: "Prompt not found",
};

function revalidatePrompts() {
  revalidatePath(publicPath("prompts"));
}

export async function createPrompt(
  input: PromptFormInput,
): Promise<PromptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = promptFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The prompt cap is enforced by the prompts_enforce_limit trigger
  // (error 54000, whose message internalError passes through).
  const supabase = await createClient();
  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("prompts")
    .insert({ title: parsed.data.title, prompt: parsed.data.prompt })
    .select("id")
    .single();
  if (error) return internalError("actions.prompts", error);

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function updatePrompt(
  id: string,
  input: PromptFormInput,
  /** `updatedAt` of the prompt the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<PromptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = promptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsed = promptFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .update({ title: parsed.data.title, prompt: parsed.data.prompt })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.prompts", error);
  if (!data) {
    const { count } = await supabase
      .from("prompts")
      .select("id", { count: "exact", head: true })
      .eq("id", parsedId.data)
      .eq("user_id", user.id);
    return (count ?? 0) > 0
      ? { status: "error", message: STALE_MESSAGE }
      : NOT_FOUND;
  }

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function setPromptStarred(
  id: string,
  starred: boolean,
): Promise<PromptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = promptIdSchema.safeParse(id);
  if (!parsedId.success || typeof starred !== "boolean") return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .update({ is_starred: starred })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.prompts", error);
  if (!data) return NOT_FOUND;

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function deletePrompt(id: string): Promise<PromptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsedId = promptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.prompts", error);
  if (!data) return NOT_FOUND;

  revalidatePrompts();
  return { status: "success", id: data.id };
}
