import type { StorageObjectRow } from "@/lib/storage-map/tree";

/** Bytes stored per bucket (storage_usage RPC). */
export type StorageUsage = {
  totalBytes: number;
  buckets: { id: string; bytes: number; objects: number }[];
};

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
