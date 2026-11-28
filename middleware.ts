import { type NextRequest } from "next/server";

import { ROUTES } from "@/constants/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { user, response, cookiesToSet } = await updateSession(request);

  // Legacy locale prefixes → English home / same path without locale
  if (pathname === "/en" || pathname === "/fr") {
    return redirectWithSession(request, "/", cookiesToSet);
  }
  if (pathname.startsWith("/en/") || pathname.startsWith("/fr/")) {
    const stripped = pathname.replace(/^\/(en|fr)/, "") || "/";
    return redirectWithSession(request, stripped, cookiesToSet);
  }

  // Public registration is locked
  if (pathname === "/register" || pathname.startsWith("/register/")) {
    return redirectWithSession(request, ROUTES.login, cookiesToSet);
  }

  const isDashboard =
    pathname === ROUTES.dashboard ||
    pathname.startsWith(`${ROUTES.dashboard}/`);
  const isLogin =
    pathname === ROUTES.login || pathname.startsWith(`${ROUTES.login}/`);

  if (isDashboard && !user) {
    return redirectWithSession(request, ROUTES.login, cookiesToSet);
  }

  if (isLogin && user) {
    return redirectWithSession(request, ROUTES.dashboard, cookiesToSet);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
