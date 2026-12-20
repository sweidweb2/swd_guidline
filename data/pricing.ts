import { createClient } from "@/lib/supabase/server";
import type { Pricing } from "@/types/pricing";
import { PRICING_ID } from "@/constants/pricing";

export async function getPricing(): Promise<Pricing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing")
    .select("name, body, updated_at")
    .eq("id", PRICING_ID)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return { name: data.name, body: data.body, updatedAt: data.updated_at };
}
