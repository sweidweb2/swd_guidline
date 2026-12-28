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
import { freelanceProjectPath, publicPath } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";
import {
  freelanceProjectIdSchema,
  freelanceProjectSchema,
  type FreelanceProjectInput,
  type FreelanceProjectValues,
} from "@/validations/freelance-project";
import { updatedAtSchema } from "@/validations/version";

export type FreelanceProjectActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

const CONTEXT = "actions.freelance-projects";
const NOT_FOUND = actionError("Project not found");

function revalidate() {
  revalidatePath(publicPath("projects"));
  revalidatePath(freelanceProjectPath("[projectId]"), "page");
  // Pricing cards show their project's name and client.
  revalidatePath(publicPath("pricings"));
}

function toColumns(v: FreelanceProjectValues) {
  return {
    client_name: v.clientName,
    client_number: v.clientNumber,
    niche: v.niche,
    name: v.name,
    description: v.description,
    type: v.type,
    status: v.status,
    start_date: v.startDate,
    deadline: v.deadline,
    completed_at: v.completedAt,
    repo_url: v.repoUrl,
    live_url: v.liveUrl,
    notes: v.notes,
  };
}

export async function createFreelanceProject(
  input: FreelanceProjectInput,
): Promise<FreelanceProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsed = freelanceProjectSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The row cap is enforced by the freelance_projects_enforce_limit trigger
  // (error 54000, whose message internalError passes through).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .insert(toColumns(parsed.data))
    .select("id")
    .single();
  if (error) return internalError(CONTEXT, error);
  revalidate();
  return { status: "success", id: data.id };
}

export async function updateFreelanceProject(
  id: string,
  input: FreelanceProjectInput,
  /** `updatedAt` of the project the form loaded (see updatedAtSchema). */
  updatedAt: string,
): Promise<FreelanceProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsedId = freelanceProjectIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsed = freelanceProjectSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const version = updatedAtSchema.safeParse(updatedAt);
  if (!version.success) return actionError(STALE_MESSAGE);

  // Only while nobody saved it since the form loaded it.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .update(toColumns(parsed.data))
    .eq("id", parsedId.data)
    .eq("updated_at", version.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError(CONTEXT, error);
  if (data) {
    revalidate();
    return { status: "success", id: data.id };
  }

  // Nothing updated: edited elsewhere (stale) or deleted (not found).
  const { data: existing, error: lookupError } = await supabase
    .from("freelance_projects")
    .select("id")
    .eq("id", parsedId.data)
    .maybeSingle();
  return match({ existing, lookupError })
    .with({ lookupError: P.not(P.nullish) }, ({ lookupError: err }) =>
      internalError(CONTEXT, err),
    )
    .with({ existing: P.not(P.nullish) }, () => actionError(STALE_MESSAGE))
    .otherwise(() => NOT_FOUND);
}

export async function deleteFreelanceProject(
  id: string,
): Promise<FreelanceProjectActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsedId = freelanceProjectIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("freelance_projects")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError(CONTEXT, error);
  if (!data) return NOT_FOUND;
  revalidate();
  return { status: "success", id: data.id };
}
