/** Limits — kept in sync with the concepts table checks / row-limit trigger. */
export const CONCEPT_LIMITS = {
  nameMin: 1,
  nameMax: 80,
  /** Sanitized resources HTML (formatting and links). */
  resourcesMax: 20_000,
  /** Most concepts there can be. */
  maxConcepts: 300,
} as const;
