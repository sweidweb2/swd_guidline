import { createClient } from "@/lib/supabase/server";
import type { MyPricing } from "@/types/my-pricing";
import type { PricingFile } from "@/types/pricing-file";

/** The signed-in user's pricings, oldest first (RLS returns only theirs). */
export async function getPricings(): Promise<MyPricing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .select(
      "id, project_name, total_amount, hour_price, updated_at, pricing_project_files(count)",
    )
    .order("created_at", { ascending: true });
  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    projectName: row.project_name,
    // numeric may come back as a string
    totalAmount: Number(row.total_amount),
    hourPrice: row.hour_price === null ? null : Number(row.hour_price),
    updatedAt: row.updated_at,
    fileCount: row.pricing_project_files[0]?.count ?? 0,
  }));
}

/** One of the signed-in user's pricings, or null (missing or not theirs). */
export async function getPricing(id: string): Promise<MyPricing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .select(
      "id, project_name, total_amount, hour_price, updated_at, pricing_project_files(count)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    projectName: data.project_name,
    totalAmount: Number(data.total_amount),
    hourPrice: data.hour_price === null ? null : Number(data.hour_price),
    updatedAt: data.updated_at,
    fileCount: data.pricing_project_files[0]?.count ?? 0,
  };
}

/** Files of a pricing, newest first (RLS: owner only). */
export async function getPricingFiles(
  pricingId: string,
): Promise<PricingFile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing_project_files")
    .select("id, pricing_id, name, path, size, created_at")
    .eq("pricing_id", pricingId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    pricingId: row.pricing_id,
    name: row.name,
    path: row.path,
    size: Number(row.size),
    createdAt: row.created_at,
  }));
}
