import { cache } from "react";

import { DOC_LIMITS } from "@/constants/scope-definition";
import { createClient } from "@/lib/supabase/server";
import type {
  ScopeDefinition,
  ScopeDefinitionDoc,
  ScopeDefinitionDocCover,
} from "@/types/scope-definition";

/** Single-row content table — the row always has id 1. */
export const SCOPE_DEFINITION_ID = 1;

export async function getScopeDefinition(): Promise<ScopeDefinition | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition")
    .select("name, description")
    .eq("id", SCOPE_DEFINITION_ID)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getScopeDefinitionDocCovers(): Promise<
  ScopeDefinitionDocCover[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scope_definition_docs")
    .select("id, cover_name, cover_description")
    .order("created_at", { ascending: true })
    .limit(DOC_LIMITS.maxDocs);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    coverName: row.cover_name,
    coverDescription: row.cover_description,
  }));
}

/** Request-cached: generateMetadata and the page share one query. */
export const getScopeDefinitionDoc = cache(
  async (id: string): Promise<ScopeDefinitionDoc | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("scope_definition_docs")
      .select("id, cover_name, cover_description, name, description, body")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      coverName: data.cover_name,
      coverDescription: data.cover_description,
      name: data.name,
      description: data.description,
      body: data.body,
    };
  },
);
