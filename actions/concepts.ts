"use server";

import { revalidatePath } from "next/cache";
import { match, P } from "ts-pattern";

import {
  actionError,
  internalError,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { CONCEPT_LIMITS } from "@/constants/concepts";
import { publicPath } from "@/constants/routes";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  conceptFormSchema,
  conceptIdSchema,
  conceptPositionSchema,
  type ConceptFormInput,
  type ConceptFormValues,
} from "@/validations/concept";
import { updatedAtSchema } from "@/validations/version";

export type ConceptActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

const CONTEXT = "actions.concepts";
const NOT_FOUND = actionError("Concept not found");
const DUPLICATE_NAME = "A concept with this name already exists";

function revalidateLearning() {
  revalidatePath(publicPath("learning"));
}

/** 23505 = the unique name index; anything else stays generic. */
function saveError(error: { code?: string }) {
  return error.code === "23505"
    ? actionError(DUPLICATE_NAME)
    : internalError(CONTEXT, error);
}

/** Validated form values with the resources sanitized (links kept). */
function parseConcept(input: ConceptFormInput) {
  const parsed = conceptFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, result: validationError(parsed.error) } as const;
  }
  const { resources: html, ...rest } = parsed.data;
  const resources = isRichTextEmpty(html)
    ? ""
    : sanitizeRichText(html, { links: true });
  // Sanitizing can add attributes (rel on links), so check the stored size.
  if (resources.length > CONCEPT_LIMITS.resourcesMax) {
    return {
      ok: false,
      result: {
        status: "validation_error",
        message: "The resources are too long",
      },
    } as const;
  }
  return {
    ok: true,
    data: { ...rest, resources } satisfies ConceptFormValues,
  } as const;
}

export async function createConcept(
  input: ConceptFormInput,
): Promise<ConceptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = parseConcept(input);
  if (!parsed.ok) return parsed.result;
  const { name, resources, order } = parsed.data;

  // One transaction: append, then move to the requested position. The cap
  // is enforced by the concepts_enforce_limit trigger (error 54000, whose
  // message internalError passes through).
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_concept", {
    p_name: name,
    p_resources: resources,
    p_position: order,
  });
  if (error) return saveError(error);

  revalidateLearning();
  return { status: "success", id: data };
}

export async function updateConcept(
  id: string,
  input: ConceptFormInput,
  /** `updatedAt` of the concept the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<ConceptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = conceptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsed = parseConcept(input);
  if (!parsed.ok) return parsed.result;
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return actionError(STALE_MESSAGE);
  const { name, resources, order } = parsed.data;

  // One transaction: update (only if nobody saved since the form loaded it),
  // then move to the requested position.
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("update_concept", {
    p_id: parsedId.data,
    p_name: name,
    p_resources: resources,
    p_position: order,
    p_expected_updated_at: version.data,
  });

  return match({ data, error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => saveError(err))
    .with({ data: "ok" }, (): ConceptActionResult => {
      revalidateLearning();
      return { status: "success", id: parsedId.data };
    })
    .with({ data: "stale" }, () => actionError(STALE_MESSAGE))
    .otherwise(() => NOT_FOUND);
}

/** Drag and drop: move a concept to `position` (1 = first). */
export async function moveConcept(
  id: string,
  position: number,
): Promise<ConceptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = conceptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsedPosition = conceptPositionSchema.safeParse(position);
  if (!parsedPosition.success) return validationError(parsedPosition.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("move_concept", {
    p_id: parsedId.data,
    p_position: parsedPosition.data,
  });

  return match(error)
    .with(P.nullish, (): ConceptActionResult => {
      revalidateLearning();
      return { status: "success", id: parsedId.data };
    })
    .with({ code: "P0002" }, () => NOT_FOUND)
    .otherwise((err) => internalError(CONTEXT, err));
}

export async function deleteConcept(id: string): Promise<ConceptActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsedId = conceptIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  // The others' positions close up in the database (after-delete trigger).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("concepts")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();

  return match({ data, error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) =>
      internalError(CONTEXT, err),
    )
    .with({ data: P.nullish }, () => NOT_FOUND)
    .with({ data: P.not(P.nullish) }, ({ data: row }): ConceptActionResult => {
      revalidateLearning();
      return { status: "success", id: row.id };
    })
    .exhaustive();
}
