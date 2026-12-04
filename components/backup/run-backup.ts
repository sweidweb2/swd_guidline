import { BACKUP_SOURCES, type BackupFormat } from "@/constants/backup";
import {
  backupFileName,
  buildJsonBackup,
  buildSqlBackup,
} from "@/lib/backup/formats";
import type {
  BackupChunk,
  BackupData,
  BackupManifest,
} from "@/lib/backup/types";

export type BackupProgress = {
  rowsDone: number;
  rowsTotal: number;
  step: string;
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

/** Reads every table page by page, then builds the file. */
export async function runBackup(
  format: BackupFormat,
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; fileName: string }> {
  onProgress({ rowsDone: 0, rowsTotal: 0, step: "Counting rows…" });
  const manifest = await fetchManifest(signal);
  const rowsTotal = manifest.sources.reduce((sum, s) => sum + s.rows, 0);

  const data: BackupData = [];
  let rowsDone = 0;
  for (const source of BACKUP_SOURCES) {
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
