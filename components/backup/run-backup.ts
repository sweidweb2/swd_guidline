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

const MAX_ATTEMPTS = 3;

/**
 * Reads every table page by page. The pages come from separate requests, so
 * a write in between could skip or duplicate rows (offset paging) or tear
 * related tables apart. The export is accepted only when every table's
 * content fingerprint is unchanged after it finishes; otherwise it is retried.
 */
async function readAllTables(
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
): Promise<BackupData> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    onProgress({ rowsDone: 0, rowsTotal: 0, step: "Counting rows…" });
    const before = await fetchManifest(signal);
    const rowsTotal = before.sources.reduce((sum, s) => sum + s.rows, 0);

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
      step: "Verifying…",
    });
    const after = await fetchManifest(signal);
    // Same hash before and after = no table changed while we were reading,
    // so the pages above all come from one consistent state.
    const unchanged = after.sources.every((a) => {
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

/** Reads every table, then builds the file. */
export async function runBackup(
  format: BackupFormat,
  onProgress: (p: BackupProgress) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; fileName: string }> {
  const data = await readAllTables(onProgress, signal);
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
