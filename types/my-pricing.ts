export type MyPricing = {
  id: string;
  projectName: string;
  /** In PRICING_CURRENCY, 2 decimals. */
  totalAmount: number;
  /** Optional hourly rate, same currency. */
  hourPrice: number | null;
  updatedAt: string;
  /** Files attached on the details page. */
  fileCount: number;
  /** Cover image path in the pricing-files bucket, or null. */
  coverImage: string | null;
  /** Signed URL of the cover's card thumbnail (or the cover), or null. */
  coverUrl: string | null;
};
