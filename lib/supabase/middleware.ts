import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { authCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/types/database";

/**
 * Admin role per session, cached briefly so navigation and prefetches don't
 * each pay a profiles query. Keyed by user + session id, so signing out or in
 * as someone else never reuses a stale entry. A demoted admin keeps access
 * for at most ADMIN_TTL_MS; server actions re-verify with getVerifiedAdminUser().
 */
const ADMIN_TTL_MS = 30_000;
const ADMIN_CACHE_MAX = 500;
const adminCache = new Map<string, { isAdmin: boolean; expires: number }>();

/** Test hook: forget cached role lookups. */
export function clearAdminCache() {
  adminCache.clear();
}

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let response = NextResponse.next({ request });
  const cookiesToSet: CookieToSet[] = [];

  if (!url || !anonKey) {
    return { user: null, isAdmin: false, response, cookiesToSet };
  }

  const supabase = createServerClient<Database>(url, anonKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(nextCookies) {
        nextCookies.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        cookiesToSet.length = 0;
        nextCookies.forEach(({ name, value, options }) => {
          cookiesToSet.push({
            name,
            value,
            options: { ...authCookieOptions, ...options },
          });
        });

        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // getClaims() refreshes the session like getUser(), but verifies the JWT
  // locally (cached JWKS) when asymmetric signing keys are enabled, skipping
  // the Auth server round-trip on every request. With legacy HS256 keys it
  // falls back to a getUser() call, so behavior is never less safe.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) {
    return { user: null, isAdmin: false, response, cookiesToSet };
  }

  const user = { id: claims.sub };
  const key = `${claims.sub}:${String(claims.session_id ?? "")}`;
  const now = Date.now();
  const cached = adminCache.get(key);
  if (cached && cached.expires > now) {
    return { user, isAdmin: cached.isAdmin, response, cookiesToSet };
  }

  // RLS lets a user read their own profile row; no row → not an admin.
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .maybeSingle();
  const isAdmin = !error && profile?.role === "admin";

  // Don't cache failures: a transient DB error shouldn't lock an admin out.
  if (!error) {
    if (adminCache.size >= ADMIN_CACHE_MAX) {
      for (const [k, v] of adminCache) {
        if (v.expires <= now) adminCache.delete(k);
      }
      if (adminCache.size >= ADMIN_CACHE_MAX) adminCache.clear();
    }
    adminCache.set(key, { isAdmin, expires: now + ADMIN_TTL_MS });
  }

  return { user, isAdmin, response, cookiesToSet };
}

export function redirectWithSession(
  request: NextRequest,
  path: string,
  cookiesToSet: CookieToSet[],
) {
  const redirectResponse = NextResponse.redirect(new URL(path, request.url));
  cookiesToSet.forEach(({ name, value, options }) => {
    redirectResponse.cookies.set(name, value, options);
  });
  return redirectResponse;
}
