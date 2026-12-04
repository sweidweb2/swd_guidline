import type { BackupSource } from "@/constants/backup";

export type BackupRow = Record<string, unknown>;

export type BackupManifest = {
  sources: { source: BackupSource; rows: number }[];
};

export type BackupChunk = { rows: BackupRow[]; hasMore: boolean };

export type BackupData = { source: BackupSource; rows: BackupRow[] }[];
