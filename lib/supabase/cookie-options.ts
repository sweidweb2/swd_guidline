import type { CookieOptionsWithName } from "@supabase/ssr";

/** 30 days — long enough to stay signed in, short enough to limit a stolen cookie's lifetime. */
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

/**
 * Auth cookies are only read on the server (Server Components, actions,
 * route handlers, the proxy), so they are httpOnly: page scripts — and any
 * injected script — cannot read the session tokens.
 */
export const authCookieOptions: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: AUTH_COOKIE_MAX_AGE,
};
