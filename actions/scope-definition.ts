"use server";

import { revalidatePath } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import { match, P } from "ts-pattern";
import type { z } from "zod";

import { ROUTES, scopeDefinitionDocPath } from "@/constants/routes";
import { DOC_LIMITS } from "@/constants/scope-definition";
import { getVerifiedAdminUser } from "@/data/auth";
import { dbErrorMessage } from "@/lib/actions";
import { SCOPE_DEFINITION_ID } from "@/data/scope-definition";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  createDocSchema,
  deleteDocSchema,
  updateDocSchema,
  updateScopeDefinitionSchema,
  type CreateDocInput,
  type DeleteDocInput,
  type UpdateDocInput,
  type UpdateScopeDefinitionInput,
} from "@/validations/scope-definition";

type Failure =
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

function validationError(error: z.ZodError): Failure {
  return {
    status: "validation_error",
    message: error.issues[0]?.message ?? "Invalid data",
  };
}

/** Sanitize editor HTML; empty editor → "". Null when over `max`. */
function cleanRichText(html: string, max: number): string | null {
  if (isRichTextEmpty(html)) return "";
  const clean = sanitizeRichText(html);
  return clean.length > max ? null : clean;
}

function fromDb(
  error: PostgrestError | null,
  found: boolean,
  notFound: string,
): Failure | null {
  return match({ error, found })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => ({
      status: "error" as const,
      message: dbErrorMessage("actions.scope-definition", err),
    }))
    .with({ found: false }, () => ({
      status: "error" as const,
      message: notFound,
    }))
    .otherwise(() => null);
}

/* ---------- Page details ---------- */

export type ScopeDefinitionResult =
  { status: "success"; description: string } | Failure;

export async function updateScopeDefinition(
  input: UpdateScopeDefinitionInput,
): Promise<ScopeDefinitionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = updateScopeDefinitionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const description = cleanRichText(parsed.data.description, 50000);
  if (description === null) {
    return { status: "validation_error", message: "Description is too long" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition")
    .update({ name: parsed.data.name, description, updated_by: user.id })
    .eq("id", SCOPE_DEFINITION_ID)
    .select("id")
    .maybeSingle();

  const failure = fromDb(
    error,
    Boolean(data),
    "Nothing was saved — the page content is missing",
  );
  if (failure) return failure;

  revalidatePath(ROUTES.scopeDefinition);
  return { status: "success", description };
}

/* ---------- Docs ---------- */

export type DocResult =
  | { status: "success"; id: string; description: string; body: string }
  | Failure;

export async function createScopeDefinitionDoc(
  input: CreateDocInput,
): Promise<DocResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = createDocSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("scope_definition_docs")
    .select("id", { count: "exact", head: true });
  if (countError)
    return {
      status: "error",
      message: dbErrorMessage("actions.scope-definition", countError),
    };
  if ((count ?? 0) >= DOC_LIMITS.maxDocs) {
    return {
      status: "error",
      message: `You can have at most ${DOC_LIMITS.maxDocs} documents`,
    };
  }

  const { data, error } = await supabase
    .from("scope_definition_docs")
    .insert({
      cover_name: parsed.data.coverName,
      cover_description: parsed.data.coverDescription,
      name: parsed.data.name,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  const failure = fromDb(error, Boolean(data), "Document was not created");
  if (failure) return failure;
  if (!data) return { status: "error", message: "Document was not created" };

  revalidatePath(ROUTES.scopeDefinition);
  return { status: "success", id: data.id, description: "", body: "" };
}

export async function updateScopeDefinitionDoc(
  input: UpdateDocInput,
): Promise<DocResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = updateDocSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const description = cleanRichText(
    parsed.data.description,
    DOC_LIMITS.descriptionMax,
  );
  const body = cleanRichText(parsed.data.body, DOC_LIMITS.bodyMax);
  if (description === null || body === null) {
    return {
      status: "validation_error",
      message: `${description === null ? "Description" : "Body"} is too long`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition_docs")
    .update({
      cover_name: parsed.data.coverName,
      cover_description: parsed.data.coverDescription,
      name: parsed.data.name,
      description,
      body,
      updated_by: user.id,
    })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();

  const failure = fromDb(
    error,
    Boolean(data),
    "Document not found — it may have been deleted",
  );
  if (failure) return failure;

  revalidatePath(ROUTES.scopeDefinition);
  revalidatePath(scopeDefinitionDocPath(parsed.data.id));
  return { status: "success", id: parsed.data.id, description, body };
}

export async function deleteScopeDefinitionDoc(
  input: DeleteDocInput,
): Promise<DocResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = deleteDocSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition_docs")
    .delete()
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();

  const failure = fromDb(
    error,
    Boolean(data),
    "Document not found — it may have been deleted",
  );
  if (failure) return failure;

  revalidatePath(ROUTES.scopeDefinition);
  revalidatePath(scopeDefinitionDocPath(parsed.data.id));
  return { status: "success", id: parsed.data.id, description: "", body: "" };
}
