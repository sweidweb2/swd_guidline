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

const email = process.env.SEED_EMAIL ?? "Asweid657@gmail.com";
const password = process.env.SEED_PASSWORD;
const fullName = process.env.SEED_NAME ?? "Asweid";

if (!password) {
  console.error("Set SEED_PASSWORD (and optionally SEED_EMAIL / SEED_NAME)");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: listed, error: listError } = await admin.auth.admin.listUsers({
  page: 1,
  perPage: 200,
});

if (listError) {
  console.error("Failed to list users:", listError.message);
  process.exit(1);
}

const existing = listed.users.find(
  (user) => user.email?.toLowerCase() === email.toLowerCase(),
);

if (existing) {
  const { error: updateError } = await admin.auth.admin.updateUserById(
    existing.id,
    {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    },
  );
  if (updateError) {
    console.error("Failed to update existing user:", updateError.message);
    process.exit(1);
  }

  const { error: profileError } = await admin.from("profiles").upsert({
    id: existing.id,
    email,
    full_name: fullName,
  });
  if (profileError) {
    console.error("Failed to upsert profile:", profileError.message);
    process.exit(1);
  }

  console.log(`Updated existing admin: ${email}`);
  process.exit(0);
}

const { data, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName },
});

if (error || !data.user) {
  console.error("Failed to create user:", error?.message ?? "unknown error");
  process.exit(1);
}

const { error: profileError } = await admin
  .from("profiles")
  .update({ full_name: fullName, email })
  .eq("id", data.user.id);

if (profileError) {
  console.error("Failed to update profile:", profileError.message);
  process.exit(1);
}

console.log(`Seeded admin: ${email}`);
