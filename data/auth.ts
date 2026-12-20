import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { PortalUser } from "@/types/user";

/**
 * Verified auth user via `getUser()` (Auth server round-trip, so revoked
 * sessions are rejected). Signed in is not enough for anything in this app:
 * server actions use `requireAdminUser()` (actions/_shared.ts), which builds
 * on `getVerifiedAdminUser()` below.
 */
export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Session claims via `getClaims()` — verified locally against the cached
 * JWKS when asymmetric signing keys are enabled (falls back to `getUser()`
 * otherwise). Cheap enough for every render. Use for **reads** only.
 */
const getSessionClaims = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
});

/**
 * Signed-in user's id from the session claims (no Auth server round-trip,
 * no profile query). For **reads** such as search endpoints, where RLS
 * still scopes the data; writes use `requireAdminUser()`.
 */
export const getSessionUserId = cache(async (): Promise<string | null> => {
  const claims = await getSessionClaims();
  return typeof claims?.sub === "string" && claims.sub ? claims.sub : null;
});

async function loadPortalUser(
  id: string,
  fallback: { email?: string; fullName?: string },
): Promise<PortalUser> {
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", id)
    .maybeSingle();

  // A failed lookup is not "no profile": don't silently demote an admin
  // (callers would redirect them, fighting the proxy's cached role).
  if (error) {
    console.error("[data.auth.profile]", error);
    throw new Error("Could not load the user profile");
  }

  if (profile) {
    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      isAdmin: profile.role === "admin",
    };
  }

  // No profile row → never an admin.
  const email = fallback.email ?? "";
  return {
    id,
    email,
    fullName: fallback.fullName ?? (email.split("@")[0] || "User"),
    isAdmin: false,
  };
}

/** Signed-in user + profile for rendering (claims-based, request-cached). */
export const getCurrentPortalUser = cache(
  async (): Promise<PortalUser | null> => {
    const claims = await getSessionClaims();
    if (!claims?.sub) return null;
    const metadata = claims.user_metadata as { full_name?: string } | undefined;
    return loadPortalUser(claims.sub, {
      email: claims.email,
      fullName: metadata?.full_name,
    });
  },
);

/**
 * Admin check for **server actions**: session verified with the Auth server
 * (`getUser()`), then role read from the profile. Request-cached.
 */
export const getVerifiedAdminUser = cache(
  async (): Promise<PortalUser | null> => {
    const user = await getAuthUser();
    if (!user) return null;
    try {
      const portalUser = await loadPortalUser(user.id, { email: user.email });
      return portalUser.isAdmin ? portalUser : null;
    } catch {
      // Already logged; actions treat an unverifiable role as "not admin".
      return null;
    }
  },
);
