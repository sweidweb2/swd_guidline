/** Limits — kept in sync with the cvs / cv_sections table checks. */
export const CV_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  jobTitleMax: 100,
  addressMax: 200,
  emailMax: 254,
  phoneMax: 30,
  linkedinUrlMax: 300,
  /** Most CVs one user can have. */
  maxCvs: 20,
} as const;

export const CV_SECTION_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  /** Sanitized HTML length (the table allows 30,000). */
  bodyMax: 30_000,
  /** Most sections in one CV. */
  maxSections: 30,
} as const;
