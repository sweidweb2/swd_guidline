import "server-only";

import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Server-side cache of signed URLs for private objects.
 *
 * Signing a path gives a new URL (new token) every time, so the browser
 * treats each visit's cover as a new image and downloads it again. Reusing
 * the same URL for most of its lifetime lets the browser cache work.
 *
 * Safe to share between users: a path is only signed (or looked up here)
 * after the caller read it from a row RLS let them see, and the URL is
 * scoped to that one object.
 */
type Entry = { url: string | null; expiresAt: number };

const cache = new Map<string, Entry>();

/** Most entries kept; the oldest go first when it's full. */
const MAX_ENTRIES = 5000;
/** A cached URL is handed out only while it has this long left. */
const MIN_REMAINING_MS = 10 * 60 * 1000;
/** Missing objects (e.g. covers saved before thumbnails) are rechecked after this. */
const MISSING_TTL_MS = 10 * 60 * 1000;

function keyOf(bucket: string, path: string) {
  return `${bucket}\u0000${path}`;
}

function remember(key: string, entry: Entry) {
  // Re-inserting moves the key to the end, so Map order is oldest first.
  cache.delete(key);
  cache.set(key, entry);
  for (const oldest of cache.keys()) {
    if (cache.size <= MAX_ENTRIES) break;
    cache.delete(oldest);
  }
}

/**
 * Signed URLs for `paths` in a private bucket, in one storage request for
 * whatever isn't cached. Missing objects are left out of the map.
 */
export async function signPaths(
  supabase: Supabase,
  bucket: string,
  paths: (string | null | undefined)[],
  ttlSeconds: number,
  logTag: string,
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const now = Date.now();
  const toSign: string[] = [];

  for (const path of new Set(paths)) {
    if (!path) continue;
    const hit = cache.get(keyOf(bucket, path));
    if (hit && hit.expiresAt - now > MIN_REMAINING_MS) {
      if (hit.url) urls.set(path, hit.url);
    } else {
      toSign.push(path);
    }
  }
  if (toSign.length === 0) return urls;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(toSign, ttlSeconds);
  // A missing cover just shows the placeholder; never break the page.
  if (error || !data) {
    console.error(`[${logTag}]`, error);
    return urls;
  }

  // Counted from before the request, so a cached URL never outlives its token.
  const expiresAt = now + ttlSeconds * 1000;
  const signed = new Set<string>();
  for (const item of data) {
    if (!item.path) continue;
    if (item.signedUrl && !item.error) {
      urls.set(item.path, item.signedUrl);
      remember(keyOf(bucket, item.path), { url: item.signedUrl, expiresAt });
      signed.add(item.path);
    }
  }
  for (const path of toSign) {
    if (!signed.has(path)) {
      remember(keyOf(bucket, path), {
        url: null,
        expiresAt: now + MISSING_TTL_MS + MIN_REMAINING_MS,
      });
    }
  }
  return urls;
}

/** Drops cached URLs for objects that were just deleted or replaced. */
export function forgetSignedPaths(bucket: string, paths: string[]) {
  for (const path of paths) cache.delete(keyOf(bucket, path));
}
