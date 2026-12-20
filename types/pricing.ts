import type { Tables } from "@/types/database";

export type PricingRow = Tables<"pricing">;

/** Fields shown on the pricing page. */
export type Pricing = Pick<PricingRow, "name" | "body"> & {
  /** The row's updated_at as loaded; saves send it back (see updatedAtSchema). */
  updatedAt: string;
};
