import { createClient } from "@/lib/supabase/server";
import type { Prompt } from "@/types/prompt";

/**
 * A user's own prompts: starred first, then most recently edited. Filtered by
 * owner here as well as by RLS, so nobody else's prompts can ever show.
 */
export async function getPrompts(userId: string): Promise<Prompt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .select("id, title, prompt, is_starred, created_at, updated_at")
    .eq("user_id", userId)
    .order("is_starred", { ascending: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    prompt: row.prompt,
    isStarred: row.is_starred,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
