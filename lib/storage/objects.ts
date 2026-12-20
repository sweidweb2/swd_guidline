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
