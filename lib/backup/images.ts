import { INSPIRATION_IMAGES_BUCKET } from "@/constants/inspiration-images";
import { PROJECT_IMAGES_BUCKET } from "@/constants/projects";
import type { BackupData, BackupRow } from "@/lib/backup/types";

export type BackupImage = { bucket: string; path: string };

/** Tables that point at files in storage, and the bucket each one uses. */
export const IMAGE_SOURCES = [
  { source: "public.projects", bucket: PROJECT_IMAGES_BUCKET },
  { source: "public.inspiration_images", bucket: INSPIRATION_IMAGES_BUCKET },
] as const;

/** Object paths are `folder/<uuid>.<ext>`; anything else is not fetched. */
const SAFE_PATH_RE = /^[a-z0-9-]+\/[0-9a-f-]{36}\.[a-z]{3,4}$/;

export function isSafeImagePath(path: string): boolean {
  return SAFE_PATH_RE.test(path);
}

/** Every distinct image file the exported rows refer to. */
export function imagesReferencedBy(
  rows: (BackupData[number] | undefined)[],
): BackupImage[] {
  const seen = new Set<string>();
  const out: BackupImage[] = [];
  for (const table of rows) {
    const bucket = IMAGE_SOURCES.find(
      (s) => s.source === table?.source,
    )?.bucket;
    if (!bucket || !table) continue;
    for (const row of table.rows as BackupRow[]) {
      const path = row.image_path;
      if (typeof path !== "string" || !path) continue;
      const key = `${bucket}/${path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ bucket, path });
    }
  }
  return out;
}

export function imageZipName(image: BackupImage): string {
  return `${image.bucket}/${image.path}`;
}
