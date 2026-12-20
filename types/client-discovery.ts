import type { Tables } from "@/types/database";

export type ClientDiscoveryRow = Tables<"client_discovery">;

/** Fields shown on the client discovery page. */
export type ClientDiscovery = Pick<
  ClientDiscoveryRow,
  "name" | "description"
> & {
  /** The row's updated_at as loaded; saves send it back (see updatedAtSchema). */
  updatedAt: string;
};

export type ClientDiscoveryPhaseRow = Tables<"client_discovery_phases">;

/** A phase as used by the page and forms. */
export type ClientDiscoveryPhase = {
  id: string;
  name: string;
  description: string;
  orderNumber: number;
  /** The row's updated_at as loaded; saves send it back (see updatedAtSchema). */
  updatedAt: string;
};
