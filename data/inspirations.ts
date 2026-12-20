import { unstable_cache } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { hostLabel } from "@/lib/url";
import type { Inspiration } from "@/types/inspiration";
import { INSPIRATIONS_TAG } from "@/constants/inspirations";

/**
 * Inspirations list, cached across requests until a write calls
 * `updateTag(INSPIRATIONS_TAG)`, so page views don't hit the database.
 * The table is admin-only (RLS) and `cookies()` isn't allowed inside
 * `unstable_cache`, so this reads with the service-role client; only admins
 * reach the /inspirations page (proxy + marketing layout).
 */
export const getInspirations = unstable_cache(
  async (): Promise<Inspiration[]> => {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("inspirations")
      .select("id, path, category, starred")
      .order("created_at", { ascending: false });

    if (error) {
      // CI builds use placeholder Supabase credentials; prerender an empty
      // list there instead of failing. At runtime errors still surface.
      if (process.env.NEXT_PHASE === "phase-production-build") return [];
      throw error;
    }
    return (data ?? []).map((row) => ({
      id: row.id,
      url: row.path,
      category: row.category,
      title: hostLabel(row.path),
      starred: row.starred,
    }));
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
