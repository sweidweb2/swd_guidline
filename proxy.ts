import { NextResponse, type NextRequest } from "next/server";

import { ROUTES } from "@/constants/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/middleware";

const isUnder = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

/**
 * Admin-only app (Next 16 proxy). All content is confidential, so every page
 * and API route requires a signed-in **admin**:
 *   • /login is the only page anyone can open (admins are sent on to the
 *     dashboard).
 *   • Other pages redirect non-admins to /login.
 *   • API routes answer non-admins with 401 JSON (no redirect for fetch()).
 * Server actions and pages still check auth themselves; the proxy is the
 * outer wall, not the only one.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { isAdmin, response, cookiesToSet } = await updateSession(request);

  if (isUnder(pathname, ROUTES.login)) {
    return isAdmin
      ? redirectWithSession(request, ROUTES.dashboard, cookiesToSet)
      : response;
  }

  if (isAdmin) return response;

  if (isUnder(pathname, "/api")) {
    const denied = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
    cookiesToSet.forEach(({ name, value, options }) => {
      denied.cookies.set(name, value, options);
    });
    return denied;
  }

  return redirectWithSession(request, ROUTES.login, cookiesToSet);
}

/**
 * Everything except build assets and non-confidential public art needed by
 * the login page / browser chrome (favicons, brand logos, robots.txt).
 * `_next/image` only serves images allowed by next.config `images` (public/
 * art and public storage buckets), which are reachable without it anyway.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico$|icon\\.png$|apple-icon\\.png$|robots\\.txt$|brand/|images/).*)",
  ],
};
