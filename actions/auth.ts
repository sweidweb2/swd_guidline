"use server";

import { createHash } from "node:crypto";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";
import {
  actionError,
  internalError,
  parseInput,
  type ActionResult,
} from "@/actions/_shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, type LoginInput } from "@/validations/auth";

const WINDOW_SECONDS = 15 * 60;
/** Attempts per IP + email (stops password guessing on one account). */
const PER_ACCOUNT_LIMIT = 5;
/** Attempts per IP across all emails (stops credential stuffing). */
const PER_IP_LIMIT = 30;

const TOO_MANY = "Too many sign-in attempts. Try again in 15 minutes.";

async function clientIp() {
  const h = await headers();
  // x-real-ip / first x-forwarded-for hop are set by the hosting proxy.
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

const rateKey = (...parts: string[]) =>
  `login:${createHash("sha256").update(parts.join("|")).digest("hex")}`;

export async function login(input: LoginInput): Promise<ActionResult> {
  const parsed = parseInput(loginSchema, input, "Invalid credentials");
  if (!parsed.ok) return parsed.result;

  // Supabase Auth only sees this server's IP, so its own per-IP limit would
  // be one shared bucket for every visitor. Rate-limit per real client here.
  const ip = await clientIp();
  const email = parsed.data.email.toLowerCase();
  const accountKey = rateKey("acct", ip, email);
  const ipKey = rateKey("ip", ip);

  const admin = createAdminClient();
  const [account, perIp] = await Promise.all([
    admin.rpc("hit_rate_limit", {
      p_key: accountKey,
      p_limit: PER_ACCOUNT_LIMIT,
      p_window_seconds: WINDOW_SECONDS,
    }),
    admin.rpc("hit_rate_limit", {
      p_key: ipKey,
      p_limit: PER_IP_LIMIT,
      p_window_seconds: WINDOW_SECONDS,
    }),
  ]);

  // Fail closed: if the limiter is unavailable, do not allow unlimited guesses.
  if (account.error || perIp.error) {
    return internalError("auth.login.rateLimit", account.error ?? perIp.error);
  }
  if (!account.data || !perIp.data) return actionError(TOO_MANY);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "over_request_rate_limit") return actionError(TOO_MANY);
    // One generic message: no hints about which part was wrong.
    console.error("[auth.login]", error.code ?? error.message);
    return actionError("Invalid email or password");
  }

  // The whole app is admin-only: don't leave a non-admin session behind.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError || profile?.role !== "admin") {
    const { error: signOutError } = await supabase.auth.signOut();
    // The proxy still blocks a leftover non-admin session; just record it.
    if (signOutError) console.error("[auth.login.signOut]", signOutError);
    if (profileError) {
      return internalError("auth.login.profile", profileError);
    }
    // Same message as a wrong password: don't confirm that the credentials
    // of a non-admin account are valid.
    console.error("[auth.login]", "non_admin");
    return actionError("Invalid email or password");
  }

  await admin.rpc("reset_rate_limit", { p_key: accountKey });
  redirect(ROUTES.dashboard);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(ROUTES.login);
}
