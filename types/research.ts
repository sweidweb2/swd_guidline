/** What a card needs (no full text). */
export type ResearchSummary = {
  id: string;
  title: string;
  category: string;
  /** First characters of the text, for the card. */
  excerpt: string;
  isStarred: boolean;
  /** true = English (left to right), false = Arabic (right to left). */
  isLtr: boolean;
  imagePath: string | null;
  /**
   * Signed URL of the cover, or null. In lists it's the card thumbnail when
   * there is one; a single research (detail page) gets the full cover.
   */
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

/** One research with everything needed to read or edit it. */
export type Research = ResearchSummary & {
  /** Sanitized rich-text HTML ("" when there's none). */
  body: string;
  /** Markdown, or null. */
  markdown: string | null;
  /** Who presented the research, or null. */
  speaker: string | null;
  /** Sanitized references HTML (bullets, links; "" when there's none). */
  references: string;
};

export type ResearchSearchResult = {
  id: string;
  title: string;
  category: string;
  imageUrl: string | null;
  isStarred: boolean;
  /** true = English (left to right), false = Arabic (right to left). */
  isLtr: boolean;
  /** Where the query was found. */
  matchedIn: "title" | "category" | "text";
  /** Text around the match (or the start of the text). */
  snippet: string;
};

export type ResearchSearchResponse = {
  query: string;
  /** "title" = matched titles / categories; "text" = deep search fallback. */
  mode: "title" | "text";
  results: ResearchSearchResult[];
};
