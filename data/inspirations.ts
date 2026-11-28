import { createClient } from "@/lib/supabase/server";
import type { Inspiration } from "@/types/inspiration";

function hostTitle(path: string) {
  try {
    return new URL(path).hostname.replace(/^www\./, "");
  } catch {
    return path;
  }
}

function toInspiration(row: {
  id: string;
  path: string;
  category: string;
}): Inspiration {
  const host = hostTitle(row.path);
  return {
    id: row.id,
    url: row.path,
    category: row.category,
    title: host,
    description: `${row.category}: ${host}`,
  };
}

export async function getInspirations(): Promise<Inspiration[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inspirations")
    .select("id, path, category")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toInspiration);
}

export async function getInspirationCategories(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inspirations")
    .select("category")
    .order("category", { ascending: true });

  if (error) throw error;

  const unique = new Set<string>();
  for (const row of data ?? []) {
    const value = row.category.trim();
    if (value) unique.add(value);
  }
  return [...unique].sort((a, b) => a.localeCompare(b));
}
