export type PricingFile = {
  id: string;
  pricingId: string;
  /** Display name, e.g. "Quote v2.pdf". */
  name: string;
  /** Object path in the pricing-files bucket. */
  path: string;
  /** Bytes. */
  size: number;
  createdAt: string;
};
