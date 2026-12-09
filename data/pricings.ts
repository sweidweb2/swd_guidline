import { createClient } from "@/lib/supabase/server";
import type { MyPricing } from "@/types/my-pricing";

/** The signed-in user's pricings, oldest first (RLS returns only theirs). */
export async function getPricings(): Promise<MyPricing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .select("id, project_name, total_amount, updated_at")
    .order("created_at", { ascending: true });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    projectName: row.project_name,
    // numeric may come back as a string
    totalAmount: Number(row.total_amount),
    updatedAt: row.updated_at,
  }));
}
