import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

async function refreshSupabaseSession(request: NextRequest): Promise<{
  response: NextResponse;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return { response: NextResponse.next({ request }) };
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

  await supabase.auth.getUser();

  return { response };
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response } = await refreshSupabaseSession(request);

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
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
