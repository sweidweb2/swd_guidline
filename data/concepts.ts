import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { ConceptResources, ConceptSummary } from "@/types/concept";

/**
 * Every concept in display order, without the resources HTML (that loads
 * when a concept's modal opens), so the page stays small and fast.
 * RLS limits reads to admins.
 */
export async function getConceptSummaries(): Promise<ConceptSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("concepts")
    .select("id, order_nb, name, has_resources, updated_at")
    .order("order_nb", { ascending: true });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    order: row.order_nb,
    name: row.name,
    hasResources: row.has_resources,
    updatedAt: row.updated_at,
  }));
}

/**
 * One concept's name, resources and edit version (what its modal and edit
 * form need), or null if it doesn't exist.
 */
export async function getConceptResources(
  id: string,
): Promise<ConceptResources | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("concepts")
    .select("name, resources, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data
    ? {
        name: data.name,
        resources: data.resources,
        updatedAt: data.updated_at,
      }
    : null;
}
