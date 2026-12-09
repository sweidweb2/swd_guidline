import { AUTH_USERS_SOURCE } from "@/constants/backup";
import type { BackupData, BackupRow } from "@/lib/backup/types";

/** Excel's hard limit for text in one cell. */
export const EXCEL_CELL_MAX = 32_767;
const TRUNCATED_NOTE = " …[truncated — full value in the JSON/SQL export]";

/** Column names across all rows, in first-seen order. */
export function columnsOf(rows: BackupRow[]): string[] {
  const seen = new Set<string>();
  for (const row of rows) for (const key of Object.keys(row)) seen.add(key);
  return [...seen];
}

/** Value for a spreadsheet cell: objects as JSON, long text truncated. */
export function toCellValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > EXCEL_CELL_MAX
    ? text.slice(0, EXCEL_CELL_MAX - TRUNCATED_NOTE.length) + TRUNCATED_NOTE
    : text;
}

/** Sheet name from a source: max 31 chars, no []:*?/\ characters. */
export function sheetNameOf(source: string): string {
  const name = source.replace(/^public\./, "").replace(/[[\]:*?/\\]/g, "_");
  return (source === AUTH_USERS_SOURCE ? "auth_users" : name).slice(0, 31);
}

export function buildJsonBackup(data: BackupData, exportedAt: Date): string {
  return JSON.stringify(
    {
      format: "swd-guideline-backup",
      version: 1,
      exported_at: exportedAt.toISOString(),
      tables: Object.fromEntries(data.map((t) => [t.source, t.rows])),
    },
    null,
    2,
  );
}

/** A Postgres literal (standard_conforming_strings on). */
export function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number")
    return Number.isFinite(value) ? String(value) : "null";
  if (typeof value === "object")
    return `${quote(JSON.stringify(value))}::jsonb`;
  return quote(String(value));
}

function quote(text: string) {
  return `'${text.replace(/'/g, "''")}'`;
}

function ident(name: string) {
  return `"${name.replace(/"/g, '""')}"`;
}

/**
 * INSERT statements for public tables, in a transaction. auth.users can't
 * be restored with plain SQL (passwords/identities live elsewhere), so those
 * rows are included as commented JSON for reference.
 */
export function buildSqlBackup(data: BackupData, exportedAt: Date): string {
  const out: string[] = [
    "-- SWD Guideline database backup",
    `-- Exported at ${exportedAt.toISOString()}`,
    "-- Rows that already exist (same primary key) are skipped on restore.",
    "",
    "begin;",
    "",
  ];

  for (const { source, rows } of data) {
    if (source === AUTH_USERS_SOURCE) continue;
    out.push(`-- ${source} (${rows.length} rows)`);
    const columns = columnsOf(rows);
    const [schema, table] = source.split(".");
    for (const row of rows) {
      const values = columns.map((c) => sqlLiteral(row[c]));
      out.push(
        `insert into ${ident(schema!)}.${ident(table!)} (${columns.map(ident).join(", ")}) values (${values.join(", ")}) on conflict do nothing;`,
      );
    }
    out.push("");
  }

  out.push("commit;", "");

  const auth = data.find((t) => t.source === AUTH_USERS_SOURCE);
  if (auth) {
    out.push(
      `-- ${AUTH_USERS_SOURCE} (${auth.rows.length} users) — reference only.`,
      "-- Recreate users with the Supabase Auth admin API (passwords are not exported).",
      ...auth.rows.map((row) => `-- ${JSON.stringify(row)}`),
      "",
    );
  }

  return out.join("\n");
}

export function backupFileName(format: string, exportedAt: Date): string {
  const stamp = exportedAt.toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return `swd-backup-${stamp}.${format}`;
}
