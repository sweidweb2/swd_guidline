import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

const email = process.env.SEED_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_PASSWORD;
const fullName = process.env.SEED_NAME ?? email?.split("@")[0];

if (!email || !password) {
  console.error("Set SEED_EMAIL and SEED_PASSWORD (and optionally SEED_NAME)");
  process.exit(1);
}

if (password.length < 8) {
  console.error("SEED_PASSWORD must be at least 8 characters");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function fail(step, error) {
  console.error(`${step}:`, error?.message ?? "unknown error");
  process.exit(1);
}

// Look the account up through profiles (mirrors auth.users, unique email)
// instead of paging through every auth user.
const { data: existing, error: lookupError } = await admin
  .from("profiles")
  .select("id")
  .eq("email", email)
  .maybeSingle();
if (lookupError) fail("Failed to look up user", lookupError);

// app_metadata is service_role-only; DB triggers copy role / name / email
// into profiles (see 20261209130000_profiles_read_model.sql).
const attributes = {
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
  app_metadata: { role: "admin" },
};

const { error } = existing
  ? await admin.auth.admin.updateUserById(existing.id, attributes)
  : await admin.auth.admin.createUser({ email, ...attributes });
if (error) fail(`Failed to ${existing ? "update" : "create"} user`, error);

console.log(`${existing ? "Updated" : "Seeded"} admin: ${email}`);
