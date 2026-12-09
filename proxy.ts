import { type NextRequest } from "next/server";

import { ROUTES } from "@/constants/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/middleware";

/**
 * Refreshes the session and gates auth-only routes (Next 16 proxy). Static redirects
 * (legacy /en, /fr prefixes, locked /register) live in next.config.ts
 * `redirects()`, which run before the proxy without a session lookup.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { user, response, cookiesToSet } = await updateSession(request);

  const isLogin =
    pathname === ROUTES.login || pathname.startsWith(`${ROUTES.login}/`);

  if (!isLogin && !user) {
    return redirectWithSession(request, ROUTES.login, cookiesToSet);
  }

  if (isLogin && user) {
    return redirectWithSession(request, ROUTES.dashboard, cookiesToSet);
  }

  return response;
}

// Only routes that need a server-side session. Public marketing pages
// (/, /sections, /inspirations) resolve auth in the browser via
// /api/session, so they skip the proxy (and its Auth call) entirely,
// including link prefetches.
export const config = {
  matcher: ["/dashboard/:path*", "/login/:path*"],
};
