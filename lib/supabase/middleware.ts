import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { authCookieOptions } from "@/lib/supabase/cookie-options";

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
    return { user: null, response, cookiesToSet };
  }

  const supabase = createServerClient(url, anonKey, {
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
  const user = data?.claims ? { id: data.claims.sub } : null;

  return { user, response, cookiesToSet };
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
