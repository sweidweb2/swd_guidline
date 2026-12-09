import { NextResponse } from "next/server";

import { getCurrentPortalUser } from "@/data/auth";
import type { SessionInfo } from "@/types/session";

export const dynamic = "force-dynamic";

/**
 * UI-only session summary for static marketing pages (nav links, admin
 * affordances). Lets auth cookies stay httpOnly while pages stay static.
 *
 * Cost: anonymous → no Supabase calls; signed in → claims verified locally
 * (getClaims) + one profiles lookup, via getCurrentPortalUser(). Never use
 * this for authorization: server actions re-check with getVerifiedAdminUser().
 */
export async function GET() {
  const user = await getCurrentPortalUser();
  const body: SessionInfo = {
    authenticated: Boolean(user),
    isAdmin: Boolean(user?.isAdmin),
  };

  return NextResponse.json(body, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
