import { NextResponse, type NextRequest } from "next/server";

import { getVerifiedAdminUser } from "@/data/auth";
import { readBackupChunk } from "../_lib/read";
import { backupChunkQuerySchema } from "@/validations/backup";

export const dynamic = "force-dynamic";

/** One page of rows from one table (admins only). */
export async function GET(request: NextRequest) {
  // Full-database export via the service-role client: admins only, verified
  // against the Auth server (not just a signed-in session).
  const admin = await getVerifiedAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = backupChunkQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const chunk = await readBackupChunk(parsed.data.source, parsed.data.page);
    return NextResponse.json(chunk, {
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
