import { NextResponse } from "next/server";

import { getAuthUser } from "@/data/auth";
import { readBackupManifest } from "../_lib/read";

export const dynamic = "force-dynamic";

/** Row counts per table (portal users only). */
export async function GET() {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await readBackupManifest(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Backup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
