/** Limits — kept in sync with the resource_concepts table checks / trigger. */
export const RESOURCE_CONCEPT_LIMITS = {
  nameMax: 120,
  explanationMax: 5000,
  resourcesMax: 5000,
  /** Most concepts the page holds (row-limit trigger). */
  maxConcepts: 300,
} as const;
