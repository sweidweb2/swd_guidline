import type { CookieOptionsWithName } from "@supabase/ssr";

/** ~400 days — same as @supabase/ssr default so sessions survive browser restarts. */
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export const authCookieOptions: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: false,
  maxAge: AUTH_COOKIE_MAX_AGE,
};
