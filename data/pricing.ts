import { createClient } from "@/lib/supabase/server";
import type { Pricing } from "@/types/pricing";
import { PRICING_ID } from "@/constants/pricing";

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
