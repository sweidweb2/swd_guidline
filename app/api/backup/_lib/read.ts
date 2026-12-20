import "server-only";

import {
  AUTH_USERS_SOURCE,
  BACKUP_PAGE_SIZE,
  BACKUP_PUBLIC_TABLES,
  type BackupSource,
} from "@/constants/backup";
import type {
  BackupChunk,
  BackupManifest,
  BackupRow,
} from "@/lib/backup/types";
import { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;
type PublicTable = (typeof BACKUP_PUBLIC_TABLES)[number];

function tableOf(source: BackupSource): PublicTable {
  return source.slice("public.".length) as PublicTable;
}

/** Fields exported for Supabase Auth users (no secrets or password hashes). */
function authUserRow(user: {
  id: string;
  email?: string;
  phone?: string;
  role?: string;
  created_at: string;
  updated_at?: string;
  last_sign_in_at?: string;
  email_confirmed_at?: string;
  phone_confirmed_at?: string;
  banned_until?: string;
  is_anonymous?: boolean;
  user_metadata: Record<string, unknown>;
  app_metadata: Record<string, unknown>;
}): BackupRow {
  return {
    id: user.id,
    email: user.email ?? null,
    phone: user.phone || null,
    role: user.role ?? null,
    created_at: user.created_at,
    updated_at: user.updated_at ?? null,
    last_sign_in_at: user.last_sign_in_at ?? null,
    email_confirmed_at: user.email_confirmed_at ?? null,
    phone_confirmed_at: user.phone_confirmed_at ?? null,
    banned_until: user.banned_until ?? null,
    is_anonymous: user.is_anonymous ?? false,
    user_metadata: user.user_metadata ?? {},
    app_metadata: user.app_metadata ?? {},
  };
}

/**
 * Auth users are exported through the Auth admin API, so they're counted
 * there too (the export checks that it read exactly this many).
 */
async function countAuthUsers(admin: Admin) {
  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1,
  });
  if (error) throw error;
  return data.total ?? data.users.length;
}

/**
 * Every source's fingerprint and every public table's row count in one RPC
 * (backup_manifest), alongside the auth users count: two requests in total
 * instead of two per table.
 */
export async function readBackupManifest(): Promise<BackupManifest> {
  const admin = createAdminClient();
  const sources: BackupSource[] = [
    ...BACKUP_PUBLIC_TABLES.map((t) => `public.${t}` as const),
    AUTH_USERS_SOURCE,
  ];
  const [manifest, authUsers] = await Promise.all([
    admin.rpc("backup_manifest", { p_sources: sources }),
    countAuthUsers(admin),
  ]);
  if (manifest.error) throw manifest.error;
  const bySource = new Map(
    (manifest.data ?? []).map((row) => [row.source, row]),
  );
  return {
    sources: sources.map((source) => {
      const row = bySource.get(source);
      if (!row) throw new Error(`Backup manifest is missing ${source}`);
      return {
        source,
        rows:
          source === AUTH_USERS_SOURCE ? authUsers : Number(row.row_count ?? 0),
        fingerprint: row.fingerprint ?? "",
      };
    }),
  };
}

/** One page of rows (page is 0-based), in a stable order. */
export async function readBackupChunk(
  source: BackupSource,
  page: number,
): Promise<BackupChunk> {
  const admin = createAdminClient();

  if (source === AUTH_USERS_SOURCE) {
    const { data, error } = await admin.auth.admin.listUsers({
      page: page + 1,
      perPage: BACKUP_PAGE_SIZE,
    });
    if (error) throw error;
    return {
      rows: data.users.map(authUserRow),
      hasMore: data.users.length === BACKUP_PAGE_SIZE,
    };
  }

  const from = page * BACKUP_PAGE_SIZE;
  const { data, error } = await admin
    .from(tableOf(source))
    .select("*")
    .order("id", { ascending: true })
    .range(from, from + BACKUP_PAGE_SIZE - 1);
  if (error) throw error;
  const rows = (data ?? []) as BackupRow[];
  return { rows, hasMore: rows.length === BACKUP_PAGE_SIZE };
}

/** Signed links stay valid just long enough for the export to fetch them. */
const SIGNED_URL_SECONDS = 300;

/**
 * Short-lived download links for files in a private bucket. A path the
 * bucket no longer has comes back as null so the export can list it as
 * missing instead of failing.
 */
export async function signBackupFiles(
  bucket: string,
  paths: string[],
): Promise<Record<string, string | null>> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error) throw error;
  const out: Record<string, string | null> = {};
  for (const path of paths) out[path] = null;
  for (const item of data ?? []) {
    if (item.path && item.signedUrl && !item.error) {
      out[item.path] = item.signedUrl;
    }
  }
  return out;
}
