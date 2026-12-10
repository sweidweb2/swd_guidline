import { createClient } from "@/lib/supabase/server";

export type StorageUsage = {
  totalBytes: number;
  buckets: { id: string; bytes: number; objects: number }[];
};

/**
 * Bytes stored per bucket (admins only — the RPC refuses everyone else).
 * Returns null on failure so the stat never breaks the page.
 */
export async function getStorageUsage(): Promise<StorageUsage | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("storage_usage");
  if (error || !data) return null;

  const buckets = data.map((row) => ({
    id: row.bucket_id,
    bytes: Number(row.bytes),
    objects: Number(row.objects),
  }));
  return {
    totalBytes: buckets.reduce((sum, b) => sum + b.bytes, 0),
    buckets,
  };
}
