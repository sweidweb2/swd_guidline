/** Limits for client discovery phases — mirrored by DB check constraints. */
export const PHASE_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  descriptionMax: 20000,
  orderMin: 1,
  orderMax: 999,
  /** Most phases the page can hold. */
  maxPhases: 50,
} as const;
