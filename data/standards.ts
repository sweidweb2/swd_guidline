import { STANDARD_LIMITS } from "@/constants/standards";
import { createClient } from "@/lib/supabase/server";
import type { Standard } from "@/types/standard";

/** All web pricing standards (signed-in users only, via RLS). */
export async function getStandards(): Promise<Standard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("web_pricing_standards")
    .select("id, parent_id, name, platform, hours, min_hours, max_hours, note")
    .order("created_at", { ascending: true })
    .limit(STANDARD_LIMITS.maxStandards);
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    parentId: row.parent_id,
    name: row.name,
    platform: row.platform,
    // numeric may come back as a string
    hours: row.hours === null ? null : Number(row.hours),
    minHours: row.min_hours === null ? null : Number(row.min_hours),
    maxHours: row.max_hours === null ? null : Number(row.max_hours),
    note: row.note,
  }));
}
