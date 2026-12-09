import { unstable_cache } from "next/cache";

import { createPublicClient } from "@/lib/supabase/public";
import { hostLabel } from "@/lib/url";
import type { Inspiration } from "@/types/inspiration";

/** Cache tag for inspirations data; invalidate with `updateTag` after writes. */
export const INSPIRATIONS_TAG = "inspirations";

function toInspiration(row: {
  id: string;
  path: string;
  category: string;
}): Inspiration {
  const host = hostLabel(row.path);
  return {
    id: row.id,
    url: row.path,
    category: row.category,
    title: host,
    description: `${row.category}: ${host}`,
  };
}

/**
 * Public inspirations list, cached across requests until a write calls
 * `updateTag(INSPIRATIONS_TAG)`, which also purges the statically rendered
 * /inspirations page, so page views don't hit the database.
 */
export const getInspirations = unstable_cache(
  async (): Promise<Inspiration[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("inspirations")
      .select("id, path, category")
      .order("created_at", { ascending: false });

    if (error) {
      // CI builds use placeholder Supabase credentials; prerender an empty
      // list there instead of failing. At runtime errors still surface.
      if (process.env.NEXT_PHASE === "phase-production-build") return [];
      throw error;
    }
    return (data ?? []).map(toInspiration);
  },
  [INSPIRATIONS_TAG],
  // Hourly expiry backs up updateTag (rows edited in Studio, a failed build fetch).
  { tags: [INSPIRATIONS_TAG], revalidate: 3600 },
);

/** Unique, sorted categories derived from already-loaded items (no extra query). */
export function getInspirationCategories(items: Inspiration[]): string[] {
  const unique = new Set<string>();
  for (const item of items) {
    const value = item.category.trim();
    if (value) unique.add(value);
  }
  return [...unique].sort((a, b) => a.localeCompare(b));
}
