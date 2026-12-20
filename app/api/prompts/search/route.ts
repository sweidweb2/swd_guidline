import { NextResponse, type NextRequest } from "next/server";

import { getSessionUserId } from "@/data/auth";
import { searchPromptIds } from "@/data/prompts";
import { promptSearchSchema } from "@/validations/prompt";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Search the full text of the signed-in user's prompts (titles are filtered
 * in the page). GET /api/prompts/search?q=… → { ids }
 */
export async function GET(request: NextRequest) {
  // A read: the session claims are enough (no Auth round-trip per search);
  // RLS still limits rows to this user.
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to search" },
      { status: 401, headers: NO_STORE },
    );
  }

  const parsed = promptSearchSchema.safeParse(
    request.nextUrl.searchParams.get("q") ?? "",
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search" },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const ids = await searchPromptIds(userId, parsed.data);
    return NextResponse.json({ ids }, { headers: NO_STORE });
  } catch (error) {
    // Log details server-side; never echo database internals to the client.
    console.error("[api.prompts.search]", error);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
