import { STANDARD_LIMITS } from "@/constants/standards";
import { createClient } from "@/lib/supabase/server";
import type { Standard } from "@/types/standard";

/** All web pricing standards (signed-in users only, via RLS). */
export async function getStandards(): Promise<Standard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("web_pricing_standards")
    .select("id, parent_id, name, platform, price_range, note")
    .order("created_at", { ascending: true })
    .limit(STANDARD_LIMITS.maxStandards);
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    parentId: row.parent_id,
    name: row.name,
    platform: row.platform,
    priceRange: row.price_range,
    note: row.note,
  }));
}
