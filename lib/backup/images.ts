import { DOCUMENTS_BUCKET } from "@/constants/documents";
import { INSPIRATION_IMAGES_BUCKET } from "@/constants/inspiration-images";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { PROJECT_IMAGES_BUCKET } from "@/constants/projects";
import { RESEARCH_DOCUMENTS_BUCKET } from "@/constants/research-documents";
import { RESEARCH_IMAGES_BUCKET } from "@/constants/researches";
import type { BackupData, BackupRow } from "@/lib/backup/types";

export type BackupImage = { bucket: string; path: string };

/**
 * Every table column that points at a file in storage, and the bucket it
 * lives in. Private buckets are downloaded through short-lived signed links
 * that only an admin can request (see /api/backup/signed-urls).
 */
export const IMAGE_SOURCES = [
  {
    source: "public.projects",
    column: "image_path",
    bucket: PROJECT_IMAGES_BUCKET,
    private: false,
  },
  {
    source: "public.inspiration_images",
    column: "image_path",
    bucket: INSPIRATION_IMAGES_BUCKET,
    private: false,
  },
  {
    source: "public.documents_resources",
    column: "path",
    bucket: DOCUMENTS_BUCKET,
    private: true,
  },
  {
    source: "public.pricings",
    column: "cover_image",
    bucket: PRICING_FILES_BUCKET,
    private: true,
  },
  {
    source: "public.pricing_project_files",
    column: "path",
    bucket: PRICING_FILES_BUCKET,
    private: true,
  },
  {
    source: "public.researches",
    column: "image_path",
    bucket: RESEARCH_IMAGES_BUCKET,
    private: true,
  },
  {
    source: "public.research_documents",
    column: "path",
    bucket: RESEARCH_DOCUMENTS_BUCKET,
    private: true,
  },
] as const;

/** Buckets read through signed links rather than public URLs. */
export const PRIVATE_BACKUP_BUCKETS: readonly string[] = [
  ...new Set(IMAGE_SOURCES.filter((s) => s.private).map((s) => s.bucket)),
];

export function isPrivateBackupBucket(bucket: string): boolean {
  return PRIVATE_BACKUP_BUCKETS.includes(bucket);
}

/**
 * Object paths are `folder/[<uuid>/…]<uuid>.<ext>` (for example
 * `projects/<uuid>.jpg`, `covers/<user>/<uuid>.webp`,
 * `pricings/<user>/<pricing>/<uuid>.pdf`); anything else is not fetched.
 */
const SAFE_PATH_RE =
  /^[a-z0-9-]+(?:\/[0-9a-f-]{36}){0,2}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;

export function isSafeImagePath(path: string): boolean {
  return SAFE_PATH_RE.test(path);
}

/** Every distinct stored file the exported rows refer to. */
export function imagesReferencedBy(
  rows: (BackupData[number] | undefined)[],
): BackupImage[] {
  const seen = new Set<string>();
  const out: BackupImage[] = [];
  for (const table of rows) {
    const spec = IMAGE_SOURCES.find((s) => s.source === table?.source);
    if (!spec || !table) continue;
    for (const row of table.rows as BackupRow[]) {
      const path = row[spec.column];
      if (typeof path !== "string" || !path) continue;
      const key = `${spec.bucket}/${path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ bucket: spec.bucket, path });
    }
  }
  return out;
}

export function imageZipName(image: BackupImage): string {
  return `${image.bucket}/${image.path}`;
}
