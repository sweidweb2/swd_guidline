/** Limits — kept in sync with the pricings table checks. */
export const PRICING_LIMITS = {
  projectNameMin: 2,
  projectNameMax: 120,
  amountMax: 10_000_000,
  hourPriceMax: 10_000,
  /** Most pricings one user can have. */
  maxPricings: 200,
} as const;

/** Amounts are stored in this currency for now. */
export const PRICING_CURRENCY = "USD";

const amountFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: PRICING_CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatAmount(amount: number): string {
  return amountFormat.format(amount);
}
