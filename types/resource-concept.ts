/** A concept on the Resources → Concepts page (resource_concepts row). */
export type ResourceConcept = {
  id: string;
  category: string;
  name: string;
  /** Plain text. */
  explanation: string;
  /** Plain text: notes and links ("" when none). */
  resources: string;
  /** Edit version (the row's updated_at, as the database wrote it). */
  updatedAt: string;
};
