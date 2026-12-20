"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  standardFormSchema,
  standardIdSchema,
  type StandardFormInput,
} from "@/validations/standard";

export type StandardActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<StandardActionResult, { status: "success" }>;

/** Database errors → readable messages (tree rules come from a trigger). */
function dbError(error: { code?: string; message: string }): Failure {
  if (error.code === "23503") {
    return { status: "error", message: "The parent standard no longer exists" };
  }
  return internalError("actions.standards", error);
}

function toColumns(values: ReturnType<typeof standardFormSchema.parse>) {
  return {
    name: values.name,
    platform: values.platform,
    hours: values.hours,
    min_hours: values.minHours,
    max_hours: values.maxHours,
    note: values.note,
    parent_id: values.parentId,
  };
}

export async function createStandard(
  input: StandardFormInput,
): Promise<StandardActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = standardFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The standards cap is enforced by the web_pricing_standards_enforce_limit
  // trigger (error 54000, whose message internalError passes through).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("web_pricing_standards")
    .insert(toColumns(parsed.data))
    .select("id")
    .single();
  if (error) return dbError(error);

  revalidatePath(ROUTES.standards);
  return { status: "success", id: data.id };
}

export async function updateStandard(
  id: string,
  input: StandardFormInput,
): Promise<StandardActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = standardIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { status: "error", message: "Invalid standard" };
  }
  const parsed = standardFormSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  if (parsed.data.parentId === parsedId.data) {
    return {
      status: "validation_error",
      message: "A standard can't be its own parent",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("web_pricing_standards")
    .update(toColumns(parsed.data))
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error);
  if (!data) return { status: "error", message: "Standard not found" };

  revalidatePath(ROUTES.standards);
  return { status: "success", id: data.id };
}

/** Deletes a standard and everything nested under it (on delete cascade). */
export async function deleteStandard(
  id: string,
): Promise<StandardActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = standardIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { status: "error", message: "Invalid standard" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("web_pricing_standards")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error);
  if (!data) return { status: "error", message: "Standard not found" };

  revalidatePath(ROUTES.standards);
  return { status: "success", id: data.id };
}
