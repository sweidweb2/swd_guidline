import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { DocumentResource } from "@/types/document";

/** Documents, newest first. Files open through short-lived signed links. */
export async function getDocuments(): Promise<DocumentResource[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents_resources")
    .select("id, category, name, size, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    name: row.name,
    size: Number(row.size),
    createdAt: row.created_at,
  }));
}

/** Unique, sorted categories from already-loaded documents (no extra query). */
export function getDocumentCategories(
  documents: Pick<DocumentResource, "category">[],
): string[] {
  const unique = new Set(documents.map((doc) => doc.category.trim()));
  unique.delete("");
  return [...unique].sort((a, b) => a.localeCompare(b));
}
