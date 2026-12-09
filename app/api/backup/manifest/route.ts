import { NextResponse } from "next/server";

import { getVerifiedAdminUser } from "@/data/auth";
import { readBackupManifest } from "../_lib/read";

export const dynamic = "force-dynamic";

/** Row counts per table (admins only). */
export async function GET() {
  // Full-database export via the service-role client: admins only, verified
  // against the Auth server (not just a signed-in session).
  const admin = await getVerifiedAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    return NextResponse.json(await readBackupManifest(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    // Log details server-side; never echo DB/Auth internals to the client.
    console.error("[api.backup]", error);
    return NextResponse.json(
      { error: "Backup failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
