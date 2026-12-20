"use server";

import { revalidatePath } from "next/cache";

import { STARTUP_INVESTOR_LIMITS } from "@/constants/crm";
import { ROUTES } from "@/constants/routes";
import {
  internalError,
  requireAdminUser,
  validationError,
} from "@/actions/_shared";
import { createClient } from "@/lib/supabase/server";
import {
  startupInvestorIdSchema,
  startupInvestorSchema,
  type StartupInvestorInput,
  type StartupInvestorValues,
} from "@/validations/startup-investor";

export type StartupInvestorActionResult =
  | { status: "success"; id: string }
  | { status: "error"; message: string }
  | { status: "validation_error"; message: string };

type Failure = Exclude<StartupInvestorActionResult, { status: "success" }>;

const NOT_FOUND: Failure = { status: "error", message: "Row not found" };

function revalidate() {
  revalidatePath(ROUTES.crm);
  revalidatePath(ROUTES.crmStartupInvestors);
}

function toColumns(v: StartupInvestorValues) {
  return {
    name: v.name,
    website: v.website,
    referral_link: v.referralLink,
    referral_platform: v.referralPlatform,
    goal: v.goal,
    note: v.note,
  };
}

export async function createStartupInvestor(
  input: StartupInvestorInput,
): Promise<StartupInvestorActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsed = startupInvestorSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("startup_investors")
    .select("id", { count: "exact", head: true });
  if (countError) return internalError("actions.startup-investors", countError);
  if ((count ?? 0) >= STARTUP_INVESTOR_LIMITS.maxRows) {
    return {
      status: "error",
      message: `The table can hold at most ${STARTUP_INVESTOR_LIMITS.maxRows} rows`,
    };
  }

  const { data, error } = await supabase
    .from("startup_investors")
    .insert(toColumns(parsed.data))
    .select("id")
    .single();
  if (error) return internalError("actions.startup-investors", error);
  revalidate();
  return { status: "success", id: data.id };
}

export async function updateStartupInvestor(
  id: string,
  input: StartupInvestorInput,
): Promise<StartupInvestorActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsedId = startupInvestorIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;
  const parsed = startupInvestorSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_investors")
    .update(toColumns(parsed.data))
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.startup-investors", error);
  if (!data) return NOT_FOUND;
  revalidate();
  return { status: "success", id: data.id };
}

export async function deleteStartupInvestor(
  id: string,
): Promise<StartupInvestorActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.result;
  const parsedId = startupInvestorIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_investors")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return internalError("actions.startup-investors", error);
  if (!data) return NOT_FOUND;
  revalidate();
  return { status: "success", id: data.id };
}
