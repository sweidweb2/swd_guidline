import type { Tables } from "@/types/database";

export type ClientDiscoveryRow = Tables<"client_discovery">;

/** Fields shown on the client discovery page. */
export type ClientDiscovery = Pick<ClientDiscoveryRow, "name" | "description">;
