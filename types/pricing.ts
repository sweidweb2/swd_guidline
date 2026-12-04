import type { Tables } from "@/types/database";

export type PricingRow = Tables<"pricing">;

/** Fields shown on the pricing page. */
export type Pricing = Pick<PricingRow, "name" | "body">;
