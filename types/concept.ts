/**
 * What the Learning page lists: no resources HTML, so the page stays small
 * however many concepts there are. A concept's resources load when its
 * modal opens (GET /api/concepts/<id>).
 */
export type ConceptSummary = {
  id: string;
  /** Display position, 1..n. */
  order: number;
  name: string;
  /** Whether there are any resources to show. */
  hasResources: boolean;
  /** Edit version (the row's updated_at, as the database wrote it). */
  updatedAt: string;
};

/** One concept as its modal and edit form load it. */
export type ConceptResources = {
  name: string;
  /** Sanitized rich-text HTML ("" when none). */
  resources: string;
  updatedAt: string;
};
