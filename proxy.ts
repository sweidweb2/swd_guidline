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
 *   • If Supabase can't be reached, everything but /login gets a 503 (fail
 *     closed, but don't send a real admin to the login form).
 * Server actions and pages still check auth themselves; the proxy is the
 * outer wall, not the only one.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { isAdmin, unavailable, response, cookiesToSet } =
    await updateSession(request);

  if (isUnder(pathname, ROUTES.login)) {
    return isAdmin
      ? redirectWithSession(request, ROUTES.dashboard, cookiesToSet)
      : response;
  }

  if (isAdmin) return response;

  const isApi = isUnder(pathname, "/api");
  if (unavailable) {
    const headers = {
      "Cache-Control": "private, no-store",
      "Retry-After": "5",
    };
    return withSession(
      isApi
        ? NextResponse.json(
            { error: "Service unavailable" },
            { status: 503, headers },
          )
        : new NextResponse(
            "Service temporarily unavailable. Please try again shortly.",
            { status: 503, headers },
          ),
      cookiesToSet,
    );
  }

  if (isApi) {
    return withSession(
      NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      ),
      cookiesToSet,
    );
  }

  return redirectWithSession(request, ROUTES.login, cookiesToSet);
}

function withSession(
  res: NextResponse,
  cookiesToSet: Awaited<ReturnType<typeof updateSession>>["cookiesToSet"],
) {
  cookiesToSet.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });
  return res;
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
