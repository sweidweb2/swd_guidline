/** Limits for scope definition docs — mirrored by DB check constraints. */
export const DOC_LIMITS = {
  coverNameMin: 2,
  coverNameMax: 120,
  coverDescriptionMax: 300,
  nameMin: 2,
  nameMax: 160,
  descriptionMax: 20000,
  bodyMax: 100000,
  /** Most docs the page can hold. */
  maxDocs: 100,
} as const;
