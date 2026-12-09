import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

let client: ReturnType<typeof createSupabaseClient<Database>> | null = null;

/**
 * Cookie-less anon client for the browser. Auth cookies are httpOnly, so this
 * never acts as the user: use it only for public reads or token-authorized
 * calls such as `uploadToSignedUrl` (token minted by a server action).
 */
export function createPublicClient() {
  client ??= createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  return client;
}
