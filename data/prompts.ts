import "server-only";

import { promptSnippet } from "@/lib/prompts/snippet";
import { createClient } from "@/lib/supabase/server";
import type { PromptSummary } from "@/types/prompt";

/**
 * A user's own prompts for the list: starred first, then most recently
 * edited. Filtered by owner here as well as by RLS, so nobody else's prompts
 * can ever show.
 *
 * Only summaries go to the page (title, a one-line snippet, the length), not
 * every full text; `firstText` is the full text of the first prompt, which
 * the page opens straight away.
 */
export async function getPromptSummaries(userId: string): Promise<{
  prompts: PromptSummary[];
  firstText: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .select("id, title, prompt, is_starred, created_at, updated_at")
    .eq("user_id", userId)
    .order("is_starred", { ascending: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;

  const rows = data ?? [];
  return {
    prompts: rows.map((row) => ({
      id: row.id,
      title: row.title,
      snippet: promptSnippet(row.prompt),
      length: row.prompt.length,
      isStarred: row.is_starred,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    firstText: rows[0]?.prompt ?? null,
  };
}

/** Full text of one of the user's own prompts, or null. */
export async function getPromptText(
  id: string,
  userId: string,
): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .select("prompt")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.prompt ?? null;
}

/** Escapes LIKE wildcards so the query is matched literally. */
function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** Ids of the user's prompts whose text contains `query` (any case). */
export async function searchPromptIds(
  userId: string,
  query: string,
): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .select("id")
    .eq("user_id", userId)
    .ilike("prompt", likePattern(query));
  if (error) throw error;
  return (data ?? []).map((row) => row.id);
}
