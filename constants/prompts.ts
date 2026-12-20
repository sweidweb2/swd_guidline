/** Limits — kept in sync with the prompts table checks / row-limit trigger. */
export const PROMPT_LIMITS = {
  titleMin: 1,
  titleMax: 120,
  promptMin: 1,
  promptMax: 20_000,
  /** Most prompts one user can have. */
  maxPrompts: 500,
} as const;

/** Search through the prompts' full text (titles are filtered in the page). */
export const PROMPT_SEARCH = {
  minQuery: 2,
  maxQuery: 100,
  /** Wait after the last key before asking the server. */
  debounceMs: 250,
} as const;

/** Longest list snippet sent to the page. */
export const PROMPT_SNIPPET_MAX = 140;
