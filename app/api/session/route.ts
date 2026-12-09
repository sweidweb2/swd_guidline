import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export type SessionInfo = { authenticated: boolean; isAdmin: boolean };

const ANONYMOUS: SessionInfo = { authenticated: false, isAdmin: false };

/**
 * UI-only session summary for static marketing pages (nav links, admin
 * affordances). Lets auth cookies stay httpOnly while pages stay static.
 *
 * Cost: anonymous → no Supabase calls; signed in → JWT verified locally via
 * getClaims() (asymmetric keys) + one `profiles.role` lookup. Never use this
 * for authorization: server actions re-check with getVerifiedAdminUser().
 */
export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  let body: SessionInfo = ANONYMOUS;
  if (userId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    body = { authenticated: true, isAdmin: profile?.role === "admin" };
  }

  return NextResponse.json(body, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
