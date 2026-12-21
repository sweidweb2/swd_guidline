import { NextResponse } from "next/server";

import { getSessionUserId } from "@/data/auth";
import { getConceptResources } from "@/data/concepts";
import { conceptIdSchema } from "@/validations/concept";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * One concept's resources (the Learning page only lists names).
 * GET /api/concepts/<id> → { name, resources, updatedAt }
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/concepts/[conceptId]">,
) {
  // A read: the session claims are enough; RLS limits rows to admins.
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to see concepts" },
      { status: 401, headers: NO_STORE },
    );
  }

  const { conceptId } = await ctx.params;
  const parsed = conceptIdSchema.safeParse(conceptId);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Concept not found" },
      { status: 404, headers: NO_STORE },
    );
  }

  try {
    const concept = await getConceptResources(parsed.data);
    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404, headers: NO_STORE },
      );
    }
    return NextResponse.json(concept, { headers: NO_STORE });
  } catch (error) {
    // Log details server-side; never echo database internals to the client.
    console.error("[api.concepts.get]", error);
    return NextResponse.json(
      { error: "Could not load the concept" },
      { status: 500, headers: NO_STORE },
    );
  }
}
