import { createClient } from "@/lib/supabase/server";
import type { ClientDiscovery } from "@/types/client-discovery";

/** Single-row content table — the row always has id 1. */
export const CLIENT_DISCOVERY_ID = 1;

export async function getClientDiscovery(): Promise<ClientDiscovery | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery")
    .select("name, description")
    .eq("id", CLIENT_DISCOVERY_ID)
    .maybeSingle();

  if (error) throw error;
  return data;
}
