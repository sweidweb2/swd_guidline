import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { ROUTES } from "@/constants/routes";

async function getSessionUser(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      user: null,
      response: NextResponse.next({ request }),
    };
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { user, response };
}

function redirectWithCookies(
  request: NextRequest,
  path: string,
  from: NextResponse,
) {
  const redirectResponse = NextResponse.redirect(new URL(path, request.url));
  from.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie.name, cookie.value);
  });
  return redirectResponse;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { user, response } = await getSessionUser(request);

  // Legacy locale prefixes → English home / same path without locale
  if (pathname === "/en" || pathname === "/fr") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname.startsWith("/en/") || pathname.startsWith("/fr/")) {
    const stripped = pathname.replace(/^\/(en|fr)/, "") || "/";
    return NextResponse.redirect(new URL(stripped, request.url));
  }

  // Public registration is locked
  if (pathname === "/register" || pathname.startsWith("/register/")) {
    return redirectWithCookies(request, ROUTES.login, response);
  }

  const isDashboard =
    pathname === ROUTES.dashboard ||
    pathname.startsWith(`${ROUTES.dashboard}/`);
  const isLogin =
    pathname === ROUTES.login || pathname.startsWith(`${ROUTES.login}/`);

  if (isDashboard && !user) {
    return redirectWithCookies(request, ROUTES.login, response);
  }

  if (isLogin && user) {
    return redirectWithCookies(request, ROUTES.dashboard, response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
