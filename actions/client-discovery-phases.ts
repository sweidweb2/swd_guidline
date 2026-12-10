"use server";

import { revalidatePath } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import { match, P } from "ts-pattern";

import { PHASE_LIMITS } from "@/constants/client-discovery";
import { ROUTES } from "@/constants/routes";
import { getVerifiedAdminUser } from "@/data/auth";
import { dbErrorMessage, validationError } from "@/lib/actions";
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

export type PhaseActionResult =
  | { status: "success"; id: string; description: string }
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
  data: { id: string } | null,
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
      return { status: "success" as const, id: row.id, description };
    })
    .exhaustive();
}

export async function createPhase(
  input: PhaseFormInput,
): Promise<PhaseActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = createPhaseSchema.safeParse(input);
  if (!parsed.success)
    return validationError(parsed.error, "Invalid phase data");

  const description = cleanDescription(parsed.data.description);
  if (description === null) return TOO_LONG;

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("client_discovery_phases")
    .select("id", { count: "exact", head: true });
  if (countError)
    return {
      status: "error",
      message: dbErrorMessage("actions.client-discovery-phases", countError),
    };
  if ((count ?? 0) >= PHASE_LIMITS.maxPhases) {
    return {
      status: "error",
      message: `You can have at most ${PHASE_LIMITS.maxPhases} phases`,
    };
  }

  const { data, error } = await supabase
    .from("client_discovery_phases")
    .insert({
      name: parsed.data.name,
      order_number: parsed.data.orderNumber,
      description,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  return toResult(data, error, description);
}

export async function updatePhase(
  input: UpdatePhaseInput,
): Promise<PhaseActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

  const parsed = updatePhaseSchema.safeParse(input);
  if (!parsed.success)
    return validationError(parsed.error, "Invalid phase data");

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
    .select("id")
    .maybeSingle();

  return toResult(data, error, description);
}

export async function deletePhase(
  input: DeletePhaseInput,
): Promise<PhaseActionResult> {
  const user = await getVerifiedAdminUser();
  if (!user)
    return { status: "error", message: "You are not allowed to do that" };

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
