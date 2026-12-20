"use server";

import { revalidatePath } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import { match, P } from "ts-pattern";

import { ROUTES, scopeDefinitionDocPath } from "@/constants/routes";
import { DOC_LIMITS } from "@/constants/scope-definition";
import {
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { SCOPE_DEFINITION_ID } from "@/constants/scope-definition";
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
import { updatedAtSchema } from "@/validations/version";

type Failure =
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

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
    .with({ error: P.not(P.nullish) }, ({ error: err }) =>
      internalError("actions.scope-definition", err),
    )
    .with({ found: false }, () => ({
      status: "error" as const,
      message: notFound,
    }))
    .otherwise(() => null);
}

/* ---------- Page details ---------- */

export type ScopeDefinitionResult =
  { status: "success"; description: string; updatedAt: string } | Failure;

export async function updateScopeDefinition(
  input: UpdateScopeDefinitionInput,
  /** `updatedAt` of the content the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<ScopeDefinitionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updateScopeDefinitionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };

  const description = cleanRichText(parsed.data.description, 50000);
  if (description === null) {
    return { status: "validation_error", message: "Description is too long" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition")
    .update({ name: parsed.data.name, description, updated_by: user.id })
    .eq("id", SCOPE_DEFINITION_ID)
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, updated_at")
    .maybeSingle();

  const failure = fromDb(error, Boolean(data), STALE_MESSAGE);
  if (failure) return failure;
  if (!data) return { status: "error", message: STALE_MESSAGE };

  revalidatePath(ROUTES.scopeDefinition);
  return { status: "success", description, updatedAt: data.updated_at };
}

/* ---------- Docs ---------- */

export type DocResult =
  | {
      status: "success";
      id: string;
      description: string;
      body: string;
      /** The saved version (updates only). */
      updatedAt?: string;
    }
  | Failure;

export async function createScopeDefinitionDoc(
  input: CreateDocInput,
): Promise<DocResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = createDocSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The document cap is enforced by the scope_definition_docs_enforce_limit
  // trigger (error 54000, whose message internalError passes through).
  const supabase = await createClient();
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
  /** `updatedAt` of the document the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<DocResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updateDocSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };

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
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, updated_at")
    .maybeSingle();

  if (error) return internalError("actions.scope-definition", error);
  if (!data) {
    const { count } = await supabase
      .from("scope_definition_docs")
      .select("id", { count: "exact", head: true })
      .eq("id", parsed.data.id);
    return {
      status: "error",
      message:
        (count ?? 0) > 0
          ? STALE_MESSAGE
          : "Document not found — it may have been deleted",
    };
  }

  revalidatePath(ROUTES.scopeDefinition);
  revalidatePath(scopeDefinitionDocPath(parsed.data.id));
  return {
    status: "success",
    id: parsed.data.id,
    description,
    body,
    updatedAt: data.updated_at,
  };
}

export async function deleteScopeDefinitionDoc(
  input: DeleteDocInput,
): Promise<DocResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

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
