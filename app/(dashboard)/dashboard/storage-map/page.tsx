import type { Metadata } from "next";

import { StorageMapTree } from "@/components/storage-map/storage-map-tree";
import { getStorageMap, getStorageUsage } from "@/data/storage";

export const metadata: Metadata = { title: "Storage map" };

// Always live: files change with every upload.
export const dynamic = "force-dynamic";

export default async function StorageMapPage() {
  const [map, usage] = await Promise.all([getStorageMap(), getStorageUsage()]);

  if (map.status === "error") {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        {map.message}
      </div>
    );
  }

  return (
    <StorageMapTree
      buckets={map.buckets}
      truncated={map.truncated}
      usage={usage}
    />
  );
}
