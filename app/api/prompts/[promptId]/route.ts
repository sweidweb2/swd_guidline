import { NextResponse } from "next/server";

import { getSessionUserId } from "@/data/auth";
import { getPromptText } from "@/data/prompts";
import { promptIdSchema } from "@/validations/prompt";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Full text of one of the signed-in user's prompts (the list page only gets
 * summaries). GET /api/prompts/<id> → { prompt }
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/prompts/[promptId]">,
) {
  // A read: the session claims are enough; RLS still limits rows to the user.
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to see your prompts" },
      { status: 401, headers: NO_STORE },
    );
  }

  const { promptId } = await ctx.params;
  const parsed = promptIdSchema.safeParse(promptId);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Prompt not found" },
      { status: 404, headers: NO_STORE },
    );
  }

  try {
    const prompt = await getPromptText(parsed.data, userId);
    if (prompt === null) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404, headers: NO_STORE },
      );
    }
    return NextResponse.json({ prompt }, { headers: NO_STORE });
  } catch (error) {
    // Log details server-side; never echo database internals to the client.
    console.error("[api.prompts.get]", error);
    return NextResponse.json(
      { error: "Could not load the prompt" },
      { status: 500, headers: NO_STORE },
    );
  }
}
