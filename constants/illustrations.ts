/** Limits — kept in sync with the illustrations table checks. */
export const ILLUSTRATION_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  /** Characters of SVG markup (~200 KB). */
  svgMax: 200_000,
} as const;
