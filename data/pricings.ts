import "server-only";

import { cache } from "react";

import { PRICING_COVER_URL_TTL_SECONDS } from "@/constants/pricing-covers";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { coverThumbPath } from "@/lib/storage/cover-thumbs";
import { signPaths } from "@/lib/storage/signed-urls";
import { createClient } from "@/lib/supabase/server";
import type { MyPricing } from "@/types/my-pricing";
import type { PricingFile } from "@/types/pricing-file";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Signed URLs for covers, in one request (the bucket is private) and reused
 * across requests so the browser can cache them. Covers only ever show at
 * card size, so each path maps to its thumbnail when it has one.
 */
async function signCovers(
  supabase: Supabase,
  paths: string[],
): Promise<Map<string, string>> {
  const urls = await signPaths(
    supabase,
    PRICING_FILES_BUCKET,
    [...paths, ...paths.map(coverThumbPath)],
    PRICING_COVER_URL_TTL_SECONDS,
    "data.pricings.covers",
  );
  const result = new Map<string, string>();
  for (const path of paths) {
    const url = urls.get(coverThumbPath(path)) ?? urls.get(path);
    if (url) result.set(path, url);
  }
  return result;
}

/**
 * A user's own pricings, oldest first. Filtered by owner here as well as by
 * RLS, so another person's work never shows even if a policy is widened.
 */
export async function getPricings(userId: string): Promise<MyPricing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .select(
      "id, project_name, total_amount, hour_price, updated_at, cover_image, pricing_project_files(count)",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const rows = data ?? [];
  const covers = await signCovers(
    supabase,
    rows.flatMap((row) => (row.cover_image ? [row.cover_image] : [])),
  );

  return rows.map((row) => ({
    id: row.id,
    projectName: row.project_name,
    // numeric may come back as a string
    totalAmount: Number(row.total_amount),
    hourPrice: row.hour_price === null ? null : Number(row.hour_price),
    updatedAt: row.updated_at,
    fileCount: row.pricing_project_files[0]?.count ?? 0,
    coverImage: row.cover_image,
    coverUrl: row.cover_image ? (covers.get(row.cover_image) ?? null) : null,
  }));
}

/**
 * One of the user's own pricings, or null (missing or not theirs).
 * Request-cached, so the page and its metadata share one read.
 */
export const getPricing = cache(async function getPricing(
  id: string,
  userId: string,
): Promise<MyPricing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricings")
    .select(
      "id, project_name, total_amount, hour_price, updated_at, cover_image, pricing_project_files(count)",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const covers = await signCovers(
    supabase,
    data.cover_image ? [data.cover_image] : [],
  );
  return {
    id: data.id,
    projectName: data.project_name,
    totalAmount: Number(data.total_amount),
    hourPrice: data.hour_price === null ? null : Number(data.hour_price),
    updatedAt: data.updated_at,
    fileCount: data.pricing_project_files[0]?.count ?? 0,
    coverImage: data.cover_image,
    coverUrl: data.cover_image ? (covers.get(data.cover_image) ?? null) : null,
  };
});

/** Files of one of the user's own pricings, newest first. */
export async function getPricingFiles(
  pricingId: string,
  userId: string,
): Promise<PricingFile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pricing_project_files")
    .select("id, pricing_id, name, path, size, created_at")
    .eq("pricing_id", pricingId)
    .eq("user_id", userId)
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
