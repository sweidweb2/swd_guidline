import { type NextRequest } from "next/server";

import { isSignedInOnlyPath, ROUTES } from "@/constants/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/middleware";

/**
 * Refreshes the session and gates auth-only routes (Next 16 proxy). Static redirects
 * (legacy /en, /fr prefixes, locked /register) live in next.config.ts
 * `redirects()`, which run before the proxy without a session lookup.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { user, response, cookiesToSet } = await updateSession(request);

  const isDashboard =
    pathname === ROUTES.dashboard ||
    pathname.startsWith(`${ROUTES.dashboard}/`);
  const isLogin =
    pathname === ROUTES.login || pathname.startsWith(`${ROUTES.login}/`);

  if ((isDashboard || isSignedInOnlyPath(pathname)) && !user) {
    return redirectWithSession(request, ROUTES.login, cookiesToSet);
  }

  if (isLogin && user) {
    return redirectWithSession(request, ROUTES.dashboard, cookiesToSet);
  }

  return response;
}

// Only routes that read the session on the server. They need the proxy to
// refresh an expired token and persist the rotated cookies (Server
// Components can't set cookies). The content pages below handle access
// themselves (admin tools / notFound), so they only get the refresh.
// Sign-in-only pages (SIGNED_IN_ONLY_PATHS) also redirect visitors to /login.
// Static pages (/, /sections, /inspirations, /about) resolve auth in the
// browser via /api/session and skip the proxy entirely.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login/:path*",
    "/media/:path*",
    "/client-discovery/:path*",
    "/cv/:path*",
    "/portfolio/:path*",
    "/pricing-guide/:path*",
    "/pricings/:path*",
    "/prompts/:path*",
    "/researches/:path*",
    "/scope-definition/:path*",
    "/standards/:path*",
  ],
};
