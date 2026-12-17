import { NextResponse, type NextRequest } from "next/server";

import { getAuthUser } from "@/data/auth";
import { searchResearches } from "@/data/researches";
import { researchSearchSchema } from "@/validations/research";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Search the signed-in user's own researches (titles and categories first,
 * then the full text). GET /api/researches/search?q=…
 */
export async function GET(request: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to search" },
      { status: 401, headers: NO_STORE },
    );
  }

  const parsed = researchSearchSchema.safeParse(
    request.nextUrl.searchParams.get("q") ?? "",
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search" },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const response = await searchResearches(user.id, parsed.data);
    return NextResponse.json(response, { headers: NO_STORE });
  } catch (error) {
    // Log details server-side; never echo database internals to the client.
    console.error("[api.researches.search]", error);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
