import { NextResponse, type NextRequest } from "next/server";

import { getAuthUser } from "@/data/auth";
import { readBackupChunk } from "../_lib/read";
import { backupChunkQuerySchema } from "@/validations/backup";

export const dynamic = "force-dynamic";

/** One page of rows from one table (portal users only). */
export async function GET(request: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const message = error instanceof Error ? error.message : "Backup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
