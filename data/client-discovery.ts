import { PHASE_LIMITS } from "@/constants/client-discovery";
import { createClient } from "@/lib/supabase/server";
import type {
  ClientDiscovery,
  ClientDiscoveryPhase,
} from "@/types/client-discovery";
import { CLIENT_DISCOVERY_ID } from "@/constants/client-discovery";

export async function getClientDiscovery(): Promise<ClientDiscovery | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery")
    .select("name, description, updated_at")
    .eq("id", CLIENT_DISCOVERY_ID)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return {
    name: data.name,
    description: data.description,
    updatedAt: data.updated_at,
  };
}

export async function getClientDiscoveryPhases(): Promise<
  ClientDiscoveryPhase[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_discovery_phases")
    .select("id, name, description, order_number, updated_at")
    .order("order_number", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(PHASE_LIMITS.maxPhases);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    orderNumber: row.order_number,
    updatedAt: row.updated_at,
  }));
}
