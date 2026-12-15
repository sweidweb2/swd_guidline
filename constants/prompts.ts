/** Limits — kept in sync with the prompts table checks / row-limit trigger. */
export const PROMPT_LIMITS = {
  titleMin: 1,
  titleMax: 120,
  promptMin: 1,
  promptMax: 20_000,
  /** Most prompts one user can have. */
  maxPrompts: 500,
} as const;
