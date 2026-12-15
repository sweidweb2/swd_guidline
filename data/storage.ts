import { createClient } from "@/lib/supabase/server";
import type { StorageObjectRow } from "@/lib/storage-map/tree";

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

export type StorageMapBucket = {
  id: string;
  public: boolean;
  /** Bytes, or null when the bucket has no limit. */
  fileSizeLimit: number | null;
  /** null = any type. */
  allowedMimeTypes: string[] | null;
  objects: StorageObjectRow[];
};

export type StorageMap =
  | { status: "success"; buckets: StorageMapBucket[]; truncated: boolean }
  | { status: "error"; message: string };

/** Limit of storage_map_objects(); reaching it means the list is cut. */
const OBJECTS_CAP = 5000;

/** Buckets with their files (admins only — the RPCs refuse everyone else). */
export async function getStorageMap(): Promise<StorageMap> {
  const supabase = await createClient();
  const [buckets, objects] = await Promise.all([
    supabase.rpc("storage_map_buckets"),
    supabase.rpc("storage_map_objects"),
  ]);
  const error = buckets.error ?? objects.error;
  if (error || !buckets.data || !objects.data) {
    console.error("[data.storage.map]", error);
    return { status: "error", message: "Could not load the storage map" };
  }

  const rows: StorageObjectRow[] = objects.data.map((o) => ({
    bucketId: o.bucket_id,
    name: o.name,
    size: Number(o.size),
    createdAt: o.created_at,
    inUse: o.in_use,
  }));

  return {
    status: "success",
    truncated: rows.length >= OBJECTS_CAP,
    buckets: buckets.data.map((b) => ({
      id: b.id,
      public: b.public,
      fileSizeLimit:
        b.file_size_limit === null ? null : Number(b.file_size_limit),
      allowedMimeTypes: b.allowed_mime_types,
      objects: rows.filter((r) => r.bucketId === b.id),
    })),
  };
}
