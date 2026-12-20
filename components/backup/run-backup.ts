import {
  BACKUP_SOURCES,
  type BackupFormat,
  type BackupSource,
} from "@/constants/backup";
import {
  backupFileName,
  buildJsonBackup,
  buildSqlBackup,
} from "@/lib/backup/formats";
import {
  IMAGE_SOURCES,
  imagesReferencedBy,
  imageZipName,
  isPrivateBackupBucket,
  isSafeImagePath,
  type BackupImage,
} from "@/lib/backup/images";
import type { ZipEntry } from "@/lib/backup/zip";
import { buildZipOffMainThread } from "@/lib/backup/zip-in-worker";
import type {
  BackupChunk,
  BackupData,
  BackupManifest,
} from "@/lib/backup/types";

export type BackupProgress = {
  rowsDone: number;
  rowsTotal: number;
  step: string;
  /** What the counters count; rows unless stated. */
  unit?: "rows" | "files";
};

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export function fetchManifest(signal: AbortSignal) {
  return getJson<BackupManifest>("/api/backup/manifest", signal);
}

const MAX_ATTEMPTS = 3;

/**
 * Reads every table page by page. The pages come from separate requests, so
 * a write in between could skip or duplicate rows (offset paging) or tear
 * related tables apart. The export is accepted only when every table's
 * content fingerprint is unchanged after it finishes; otherwise it is retried.
 */
async function readAllTables(
  sources: readonly BackupSource[],
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
): Promise<BackupData> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    onProgress({ rowsDone: 0, rowsTotal: 0, step: "Counting rows…" });
    const before = await fetchManifest(signal);
    const rowsTotal = before.sources
      .filter((s) => sources.includes(s.source))
      .reduce((sum, s) => sum + s.rows, 0);

    const data: BackupData = [];
    let rowsDone = 0;
    for (const source of sources) {
      const rows: BackupData[number]["rows"] = [];
      for (let page = 0; ; page++) {
        onProgress({
          rowsDone,
          rowsTotal: Math.max(rowsTotal, rowsDone),
          step: `Exporting ${source}`,
        });
        const chunk = await getJson<BackupChunk>(
          `/api/backup/chunk?source=${encodeURIComponent(source)}&page=${page}`,
          signal,
        );
        rows.push(...chunk.rows);
        rowsDone += chunk.rows.length;
        if (!chunk.hasMore) break;
      }
      data.push({ source, rows });
    }

    onProgress({
      rowsDone,
      rowsTotal: Math.max(rowsTotal, rowsDone),
      step: "Verifying…",
    });
    const after = await fetchManifest(signal);
    // Same hash before and after = no table changed while we were reading,
    // so the pages above all come from one consistent state.
    const unchanged = after.sources
      .filter((a) => sources.includes(a.source))
      .every((a) => {
        const was = before.sources.find((s) => s.source === a.source);
        const got = data.find((t) => t.source === a.source)?.rows.length;
        return (
          was?.fingerprint === a.fingerprint &&
          was?.rows === a.rows &&
          got === a.rows
        );
      });
    if (unchanged) return data;
  }
  throw new Error(
    "The data kept changing while it was exported. Try again in a moment.",
  );
}

const IMAGE_CONCURRENCY = 4;

function publicImageUrl(image: BackupImage) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("Storage address is not configured.");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${image.bucket}/${image.path}`;
}

const SIGN_BATCH = 100;

/**
 * Signed links for files in private buckets, keyed by `<bucket>/<path>`.
 * A file storage no longer has maps to null.
 */
async function signPrivateFiles(
  images: BackupImage[],
  signal: AbortSignal,
): Promise<Map<string, string | null>> {
  const byBucket = new Map<string, string[]>();
  for (const image of images) {
    if (!isPrivateBackupBucket(image.bucket) || !isSafeImagePath(image.path)) {
      continue;
    }
    byBucket.set(image.bucket, [
      ...(byBucket.get(image.bucket) ?? []),
      image.path,
    ]);
  }

  const out = new Map<string, string | null>();
  for (const [bucket, paths] of byBucket) {
    for (let i = 0; i < paths.length; i += SIGN_BATCH) {
      const res = await fetch("/api/backup/signed-urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bucket, paths: paths.slice(i, i + SIGN_BATCH) }),
        cache: "no-store",
        signal,
      });
      if (!res.ok) {
        throw new Error(`Could not prepare private files (${res.status}).`);
      }
      const { urls } = (await res.json()) as {
        urls: Record<string, string | null>;
      };
      for (const [path, url] of Object.entries(urls)) {
        out.set(`${bucket}/${path}`, url);
      }
    }
  }
  return out;
}

/**
 * Downloads every stored file: public buckets straight from their public
 * URLs, private ones through short-lived signed links. A file the database
 * lists but storage no longer has is recorded, not fatal; any other failure
 * stops the export so a backup is never silently incomplete.
 */
async function downloadImages(
  images: BackupImage[],
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
) {
  const files: (ZipEntry & { image: BackupImage })[] = [];
  const missing: { bucket: string; path: string; reason: string }[] = [];
  let done = 0;
  let next = 0;

  const report = () =>
    onProgress({
      rowsDone: done,
      rowsTotal: images.length,
      step: "Downloading files",
      unit: "files",
    });
  report();

  const signed = await signPrivateFiles(images, signal);

  async function worker() {
    while (next < images.length) {
      const image = images[next++]!;
      const isPrivate = isPrivateBackupBucket(image.bucket);
      const url = isPrivate
        ? signed.get(imageZipName(image))
        : publicImageUrl(image);
      if (!isSafeImagePath(image.path)) {
        missing.push({ ...image, reason: "unexpected path" });
      } else if (!url) {
        missing.push({ ...image, reason: "not found in storage" });
      } else {
        const res = await fetch(url, {
          cache: "no-store",
          signal,
        });
        if (res.status === 404 || res.status === 400) {
          missing.push({ ...image, reason: "not found in storage" });
        } else if (!res.ok) {
          throw new Error(`Could not download a file (${res.status}).`);
        } else {
          files.push({
            name: imageZipName(image),
            data: new Uint8Array(await res.arrayBuffer()),
            image,
          });
        }
      }
      done++;
      report();
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(IMAGE_CONCURRENCY, images.length) }, worker),
  );
  files.sort((a, b) => a.name.localeCompare(b.name));
  return { files, missing };
}

async function runImagesBackup(
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
  exportedAt: Date,
): Promise<Blob> {
  const tables = await readAllTables(
    IMAGE_SOURCES.map((s) => s.source),
    onProgress,
    signal,
  );
  const images = imagesReferencedBy(tables);
  const { files, missing } = await downloadImages(images, onProgress, signal);

  const manifest = {
    format: "swd-guideline-images-backup",
    version: 2,
    exported_at: exportedAt.toISOString(),
    note: "Files sit at <bucket>/<path>; upload each to that bucket and path to restore.",
    files: files.map((f) => ({
      bucket: f.image.bucket,
      path: f.image.path,
      bytes: f.data.length,
    })),
    missing,
  };
  onProgress({
    rowsDone: images.length,
    rowsTotal: images.length,
    step: "Building file…",
    unit: "files",
  });
  // Off the main thread: checksumming hundreds of MB would freeze the tab.
  // The files' bytes move to the worker (the manifest above is already built).
  return buildZipOffMainThread(
    [
      ...files,
      {
        name: "manifest.json",
        data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
      },
    ].map(({ name, data }) => ({ name, data })),
    exportedAt,
  );
}

/** Reads every table, then builds the file. */
export async function runBackup(
  format: BackupFormat,
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; fileName: string }> {
  if (format === "images") {
    const exportedAt = new Date();
    const blob = await runImagesBackup(onProgress, signal, exportedAt);
    return { blob, fileName: backupFileName(format, exportedAt) };
  }

  const data = await readAllTables(BACKUP_SOURCES, onProgress, signal);
  const rowsDone = data.reduce((sum, t) => sum + t.rows.length, 0);
  onProgress({
    rowsDone,
    rowsTotal: rowsDone,
    step: "Building file…",
  });
  const exportedAt = new Date();
  const fileName = backupFileName(format, exportedAt);

  let blob: Blob;
  if (format === "xlsx") {
    const { buildExcelBackup } = await import("@/lib/backup/excel");
    blob = await buildExcelBackup(data);
  } else if (format === "json") {
    blob = new Blob([buildJsonBackup(data, exportedAt)], {
      type: "application/json",
    });
  } else {
    blob = new Blob([buildSqlBackup(data, exportedAt)], {
      type: "application/sql",
    });
  }
  return { blob, fileName };
}

export function downloadBlob(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
}
