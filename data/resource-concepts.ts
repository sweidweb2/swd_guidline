import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { ResourceConcept } from "@/types/resource-concept";

/** Concepts of the Resources → Concepts page, by name. RLS: admins only. */
export async function getResourceConcepts(): Promise<ResourceConcept[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_concepts")
    .select("id, category, name, explanation, resources, updated_at");
  if (error) throw error;

  return (data ?? [])
    .map(({ updated_at, ...row }) => ({ ...row, updatedAt: updated_at }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/** Unique, sorted categories from already-loaded concepts (no extra query). */
export function getResourceConceptCategories(
  concepts: Pick<ResourceConcept, "category">[],
): string[] {
  return [...new Set(concepts.map((concept) => concept.category))].sort(
    (a, b) => a.localeCompare(b),
  );
}
