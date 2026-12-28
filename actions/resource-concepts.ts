"use server";

import { revalidatePath } from "next/cache";

import {
  actionError,
  internalError,
  parseInput,
  requireAdminUser,
  STALE_MESSAGE,
  type ActionResult,
} from "@/actions/_shared";
import { publicPath } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";
import {
  resourceConceptIdSchema,
  resourceConceptSchema,
  type ResourceConceptInput,
} from "@/validations/resource-concept";
import { updatedAtSchema } from "@/validations/version";

const NOT_FOUND = "That concept no longer exists";

export async function createResourceConcept(
  input: ResourceConceptInput,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseInput(resourceConceptSchema, input, "Invalid concept");
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const { error } = await supabase
    .from("resource_concepts")
    .insert(parsed.data);
  if (error) return internalError("actions.resource-concepts.create", error);

  revalidatePath(publicPath("concepts"));
  return { status: "success" };
}

export async function updateResourceConcept(
  id: string,
  input: ResourceConceptInput,
  /** `updatedAt` of the concept the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(resourceConceptIdSchema, id, "Invalid concept");
  if (!parsedId.ok) return parsedId.result;
  const parsed = parseInput(resourceConceptSchema, input, "Invalid concept");
  if (!parsed.ok) return parsed.result;
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return actionError(STALE_MESSAGE);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_concepts")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .eq("updated_at", version.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.resource-concepts.update", error);
  // No row: edited or deleted since the form loaded it.
  if (!data) return actionError(STALE_MESSAGE);

  revalidatePath(publicPath("concepts"));
  return { status: "success" };
}

export async function deleteResourceConcept(id: string): Promise<ActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = parseInput(resourceConceptIdSchema, id, "Invalid concept");
  if (!parsedId.ok) return parsedId.result;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_concepts")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.resource-concepts.delete", error);
  if (!data) return actionError(NOT_FOUND);

  revalidatePath(publicPath("concepts"));
  return { status: "success" };
}
