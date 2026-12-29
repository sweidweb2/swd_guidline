import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { ResearchDocument } from "@/types/research-document";

/** PostgREST / Postgres codes for "this table doesn't exist (yet)". */
const TABLE_MISSING = ["PGRST205", "42P01"];

/** Documents of one of the user's own researches, oldest first. */
export async function getResearchDocuments(
  researchId: string,
  userId: string,
): Promise<ResearchDocument[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("research_documents")
    .select("id, name, size, created_at")
    .eq("research_id", researchId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) {
    // The app can be live a moment before its migration: researches must
    // stay readable meanwhile.
    if (TABLE_MISSING.includes(error.code)) {
      console.error("[data.research-documents]", error);
      return [];
    }
    throw error;
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    size: Number(row.size),
    createdAt: row.created_at,
  }));
}
