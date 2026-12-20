import "server-only";

import type { createClient } from "@/lib/supabase/server";

/** Plain Storage object helpers shared by the server actions. */

export type Supabase = Awaited<ReturnType<typeof createClient>>;

/** True when the object is in the bucket (e.g. a browser upload finished). */
export async function objectExists(
  supabase: Supabase,
  bucket: string,
  path: string,
): Promise<boolean> {
  const { data } = await supabase.storage.from(bucket).exists(path);
  return data === true;
}

/**
 * Which of `paths` are in the bucket, in one database query
 * (existing_storage_objects; storage RLS still applies). Falls back to one
 * Storage request per path if the query fails, e.g. while the function's
 * migration hasn't reached the database yet.
 */
export async function existingObjects(
  supabase: Supabase,
  bucket: string,
  paths: string[],
): Promise<Set<string>> {
  if (paths.length === 0) return new Set();
  const { data, error } = await supabase.rpc("existing_storage_objects", {
    p_bucket: bucket,
    p_paths: paths,
  });
  if (!error && data) return new Set(data);
  if (error) console.error("[storage.existingObjects]", error);
  const found = await Promise.all(
    paths.map((path) => objectExists(supabase, bucket, path)),
  );
  return new Set(paths.filter((_, i) => found[i]));
}

/** Best-effort delete: a failure is logged under `context`, never thrown. */
export async function removeObjects(
  supabase: Supabase,
  bucket: string,
  paths: string[],
  context: string,
): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) console.error(`[${context}]`, error);
}
