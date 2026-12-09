/** Limits — kept in sync with the web_pricing_standards table checks. */
export const STANDARD_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  platformMax: 60,
  priceRangeMax: 80,
  noteMax: 1000,
  /** Levels in the tree (a root is level 1). */
  maxDepth: 5,
  /** Most standards in total. */
  maxStandards: 500,
} as const;

/** Suggestions for the platform field (any text is allowed). */
export const PLATFORM_SUGGESTIONS = [
  "Custom (Next.js)",
  "WordPress",
  "Shopify",
  "Webflow",
  "Framer",
  "Wix",
  "Squarespace",
  "WooCommerce",
] as const;
