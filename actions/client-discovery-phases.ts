"use server";

import { revalidatePath } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import { match, P } from "ts-pattern";

import { PHASE_LIMITS } from "@/constants/client-discovery";
import { ROUTES } from "@/constants/routes";
import {
  dbErrorMessage,
  requireAdminUser,
  STALE_MESSAGE,
  validationError,
} from "@/actions/_shared";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import {
  createPhaseSchema,
  deletePhaseSchema,
  updatePhaseSchema,
  type DeletePhaseInput,
  type PhaseFormInput,
  type UpdatePhaseInput,
} from "@/validations/client-discovery-phase";
import { updatedAtSchema } from "@/validations/version";

export type PhaseActionResult =
  /** `updatedAt`: the saved version (create / update). */
  | { status: "success"; id: string; description: string; updatedAt?: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<PhaseActionResult, { status: "success" }>;

/** Sanitize editor HTML; empty editor → "". Null when over the limit. */
function cleanDescription(html: string): string | null {
  if (isRichTextEmpty(html)) return "";
  const clean = sanitizeRichText(html);
  return clean.length > PHASE_LIMITS.descriptionMax ? null : clean;
}

const TOO_LONG: Failure = {
  status: "validation_error",
  message: "Description is too long",
};

function toResult(
  data: { id: string; updated_at?: string } | null,
  error: PostgrestError | null,
  description: string,
): PhaseActionResult {
  return match({ data, error })
    .with({ error: P.not(P.nullish) }, ({ error: err }) => ({
      status: "error" as const,
      message:
        err.code === "23505"
          ? "That phase number is already used by another phase"
          : dbErrorMessage("actions.client-discovery-phases", err),
    }))
    .with({ data: P.nullish }, () => ({
      status: "error" as const,
      message: "Phase not found — it may have been deleted",
    }))
    .with({ data: P.not(P.nullish) }, ({ data: row }) => {
      revalidatePath(ROUTES.clientDiscovery);
      return {
        status: "success" as const,
        id: row.id,
        description,
        updatedAt: row.updated_at,
      };
    })
    .exhaustive();
}

export async function createPhase(
  input: PhaseFormInput,
): Promise<PhaseActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = createPhaseSchema.safeParse(input);
  if (!parsed.success)
    return validationError(parsed.error, "Invalid phase data");

  const description = cleanDescription(parsed.data.description);
  if (description === null) return TOO_LONG;

  // The phase cap is enforced by the client_discovery_phases_enforce_limit
  // trigger (error 54000, whose message dbErrorMessage passes through).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery_phases")
    .insert({
      name: parsed.data.name,
      order_number: parsed.data.orderNumber,
      description,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id, updated_at")
    .single();

  return toResult(data, error, description);
}

export async function updatePhase(
  input: UpdatePhaseInput,
  /** `updatedAt` of the phase the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<PhaseActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const { user } = auth;

  const parsed = updatePhaseSchema.safeParse(input);
  if (!parsed.success)
    return validationError(parsed.error, "Invalid phase data");
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return { status: "error", message: STALE_MESSAGE };

  const description = cleanDescription(parsed.data.description);
  if (description === null) return TOO_LONG;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery_phases")
    .update({
      name: parsed.data.name,
      order_number: parsed.data.orderNumber,
      description,
      updated_by: user.id,
    })
    .eq("id", parsed.data.id)
    // Only if nobody saved since the form loaded it (no lost update).
    .eq("updated_at", version.data)
    .select("id, updated_at")
    .maybeSingle();

  if (!error && !data) {
    const { count } = await supabase
      .from("client_discovery_phases")
      .select("id", { count: "exact", head: true })
      .eq("id", parsed.data.id);
    if ((count ?? 0) > 0) return { status: "error", message: STALE_MESSAGE };
  }
  return toResult(data, error, description);
}

export async function deletePhase(
  input: DeletePhaseInput,
): Promise<PhaseActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;

  const parsed = deletePhaseSchema.safeParse(input);
  if (!parsed.success)
    return validationError(parsed.error, "Invalid phase data");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery_phases")
    .delete()
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();

  return toResult(data, error, "");
}
