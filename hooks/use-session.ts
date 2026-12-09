"use client";

import { useEffect, useState } from "react";

import type { SessionInfo } from "@/app/api/session/route";

let sessionPromise: Promise<SessionInfo> | null = null;

/**
 * Shared session request. `fresh` starts a new request (used by the navbar on
 * mount: it remounts whenever the layout changes, e.g. after login/logout);
 * other callers on the same page reuse the latest one.
 */
function loadSession(fresh: boolean): Promise<SessionInfo> {
  if (fresh) sessionPromise = null;
  sessionPromise ??= fetch("/api/session", { cache: "no-store" })
    .then((res) =>
      res.ok
        ? (res.json() as Promise<SessionInfo>)
        : { authenticated: false, isAdmin: false },
    )
    .catch(() => ({ authenticated: false, isAdmin: false }));
  return sessionPromise;
}

/**
 * Client-side session summary for UI only. Lets public pages stay static
 * (no server-side auth per view) while auth cookies remain httpOnly. Never
 * use for authorization; server actions re-check on the server.
 *
 * Returns `null` until known.
 */
export function useSession({
  fresh = false,
  skip = false,
}: {
  fresh?: boolean;
  /** Known anonymous (e.g. /login, which the proxy redirects when signed in). */
  skip?: boolean;
} = {}) {
  const [session, setSession] = useState<SessionInfo | null>(null);

  useEffect(() => {
    if (skip) return;
    let active = true;
    void loadSession(fresh).then((value) => {
      if (active) setSession(value);
    });
    return () => {
      active = false;
    };
  }, [fresh, skip]);

  return session;
}
