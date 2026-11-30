import { PHASE_LIMITS } from "@/constants/client-discovery";
import { createClient } from "@/lib/supabase/server";
import type {
  ClientDiscovery,
  ClientDiscoveryPhase,
} from "@/types/client-discovery";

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

export async function getClientDiscoveryPhases(): Promise<
  ClientDiscoveryPhase[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery_phases")
    .select("id, name, description, order_number")
    .order("order_number", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(PHASE_LIMITS.maxPhases);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    orderNumber: row.order_number,
  }));
}
