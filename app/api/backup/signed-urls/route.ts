import { NextResponse, type NextRequest } from "next/server";

import { getVerifiedAdminUser } from "@/data/auth";
import { signBackupFiles } from "../_lib/read";
import { backupSignRequestSchema } from "@/validations/backup";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Short-lived download links for files in private buckets, so the files
 * backup can include them (admins only, verified against the Auth server).
 */
export async function POST(request: NextRequest) {
  const admin = await getVerifiedAdminUser();
  if (!admin) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: NO_STORE },
    );
  }

  const parsed = backupSignRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const urls = await signBackupFiles(parsed.data.bucket, parsed.data.paths);
    return NextResponse.json({ urls }, { headers: NO_STORE });
  } catch (error) {
    // Log details server-side; never echo storage internals to the client.
    console.error("[api.backup.sign]", error);
    return NextResponse.json(
      { error: "Backup failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
