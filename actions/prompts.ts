"use server";

import { revalidatePath } from "next/cache";

import { PROMPT_LIMITS } from "@/constants/prompts";
import { publicPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { dbErrorMessage, validationError } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import {
  promptFormSchema,
  promptIdSchema,
  type PromptFormInput,
} from "@/validations/prompt";

export type PromptActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

const SIGNED_OUT: PromptActionResult = {
  status: "error",
  message: "You must be signed in",
};
const NOT_FOUND: PromptActionResult = {
  status: "error",
  message: "Prompt not found",
};

function revalidatePrompts() {
  revalidatePath(publicPath("prompts"));
}

function dbError(error: unknown): PromptActionResult {
  return { status: "error", message: dbErrorMessage("actions.prompts", error) };
}

export async function createPrompt(
  input: PromptFormInput,
): Promise<PromptActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsed = promptFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("prompts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (countError) return dbError(countError);
  if ((count ?? 0) >= PROMPT_LIMITS.maxPrompts) {
    return {
      status: "error",
      message: `You can have at most ${PROMPT_LIMITS.maxPrompts} prompts`,
    };
  }

  // user_id defaults to auth.uid() in the database.
  const { data, error } = await supabase
    .from("prompts")
    .insert({ title: parsed.data.title, prompt: parsed.data.prompt })
    .select("id")
    .single();
  if (error) return dbError(error);

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function updatePrompt(
  id: string,
  input: PromptFormInput,
): Promise<PromptActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

  const parsedId = promptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsed = promptFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .update({ title: parsed.data.title, prompt: parsed.data.prompt })
    .eq("id", parsedId.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error);
  if (!data) return NOT_FOUND;

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function setPromptStarred(
  id: string,
  starred: boolean,
): Promise<PromptActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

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
  if (error) return dbError(error);
  if (!data) return NOT_FOUND;

  revalidatePrompts();
  return { status: "success", id: data.id };
}

export async function deletePrompt(id: string): Promise<PromptActionResult> {
  const user = await getAuthUser();
  if (!user) return SIGNED_OUT;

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
  if (error) return dbError(error);
  if (!data) return NOT_FOUND;

  revalidatePrompts();
  return { status: "success", id: data.id };
}
