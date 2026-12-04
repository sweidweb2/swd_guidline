import { createClient } from "@/lib/supabase/server";
import type { Pricing } from "@/types/pricing";

/** Single-row content table — the row always has id 1. */
export const PRICING_ID = 1;

export async function getPricing(): Promise<Pricing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing")
    .select("name, body")
    .eq("id", PRICING_ID)
    .maybeSingle();

  if (error) throw error;
  return data;
}
