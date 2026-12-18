"use server";

import { revalidatePath } from "next/cache";

import { STARTUP_INVESTOR_LIMITS } from "@/constants/crm";
import { ROUTES } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { dbErrorMessage, validationError } from "@/lib/actions";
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

const FORBIDDEN: Failure = { status: "error", message: "Admins only" };
const NOT_FOUND: Failure = { status: "error", message: "Row not found" };

async function requireAdmin() {
  const user = await getCurrentPortalUser();
  return user?.isAdmin ? user : null;
}

function revalidate() {
  revalidatePath(ROUTES.crm);
  revalidatePath(ROUTES.crmStartupInvestors);
}

function dbError(error: unknown): Failure {
  return {
    status: "error",
    message: dbErrorMessage("actions.startup-investors", error),
  };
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
  if (!(await requireAdmin())) return FORBIDDEN;
  const parsed = startupInvestorSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("startup_investors")
    .select("id", { count: "exact", head: true });
  if (countError) return dbError(countError);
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
  if (error) return dbError(error);
  revalidate();
  return { status: "success", id: data.id };
}

export async function updateStartupInvestor(
  id: string,
  input: StartupInvestorInput,
): Promise<StartupInvestorActionResult> {
  if (!(await requireAdmin())) return FORBIDDEN;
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
  if (error) return dbError(error);
  if (!data) return NOT_FOUND;
  revalidate();
  return { status: "success", id: data.id };
}

export async function deleteStartupInvestor(
  id: string,
): Promise<StartupInvestorActionResult> {
  if (!(await requireAdmin())) return FORBIDDEN;
  const parsedId = startupInvestorIdSchema.safeParse(id);
  if (!parsedId.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("startup_investors")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) return dbError(error);
  if (!data) return NOT_FOUND;
  revalidate();
  return { status: "success", id: data.id };
}
