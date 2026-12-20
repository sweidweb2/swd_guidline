/** Limits — kept in sync with the researches table checks / row-limit trigger. */
export const RESEARCH_LIMITS = {
  titleMax: 150,
  categoryMax: 60,
  /** Sanitized editor HTML. */
  bodyMax: 200_000,
  /** Plain text of the body (what you actually read). */
  bodyTextMax: 100_000,
  markdownMax: 50_000,
  speakerMax: 120,
  /** Sanitized references HTML (bullets and links). */
  referencesMax: 20_000,
  /** Most researches one user can have. */
  maxResearches: 300,
} as const;

/** Words taken from the text when no title is given. */
export const AUTO_TITLE_WORDS = 8;

/** Private bucket for research cover images. */
export const RESEARCH_IMAGES_BUCKET = "research-images";
export const RESEARCH_IMAGES_FOLDER = "researches";

/** Cover image limits — the bucket only accepts webp or jpg up to 2 MB. */
export const RESEARCH_IMAGE_LIMITS = {
  sourceMaxBytes: 25 * 1024 * 1024,
  uploadMaxBytes: 2 * 1024 * 1024,
  minDimension: 200,
  /** Detail pages show the cover wide, so allow a bit more than cards. */
  maxDimension: 2000,
  qualities: [0.85, 0.8, 0.72, 0.6],
} as const;

export const RESEARCH_IMAGE_EXTS = ["webp", "jpg"] as const;
export type ResearchImageExt = (typeof RESEARCH_IMAGE_EXTS)[number];

/** Signed URLs for covers live this long (pages are rendered per request). */
export const RESEARCH_IMAGE_URL_TTL_SECONDS = 60 * 60;

/** Search: shortest query, most results in the dropdown, snippet size. */
export const RESEARCH_SEARCH = {
  minQuery: 2,
  maxQuery: 100,
  maxResults: 8,
  /** Characters of context on each side of the match. */
  snippetRadius: 60,
} as const;
