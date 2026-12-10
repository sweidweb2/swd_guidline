import type { BackupSource } from "@/constants/backup";

export type BackupRow = Record<string, unknown>;

export type BackupManifest = {
  /** `fingerprint` hashes the whole table; equal hashes = unchanged data. */
  sources: { source: BackupSource; rows: number; fingerprint: string }[];
};

export type BackupChunk = { rows: BackupRow[]; hasMore: boolean };

export type BackupData = { source: BackupSource; rows: BackupRow[] }[];
