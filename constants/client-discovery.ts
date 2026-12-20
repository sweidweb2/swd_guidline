/** Limits for client discovery phases — mirrored by DB check constraints. */
export const PHASE_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  descriptionMax: 20000,
  orderMin: 0,
  orderMax: 999,
  /** Most phases the page can hold. */
  maxPhases: 50,
} as const;

/** Single-row content table — the row always has id 1. */
export const CLIENT_DISCOVERY_ID = 1;
