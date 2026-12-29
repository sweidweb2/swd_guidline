/** A document attached to a research. */
export type ResearchDocument = {
  id: string;
  /** Display name, e.g. "Paper.pdf". */
  name: string;
  /** Bytes. */
  size: number;
  createdAt: string;
};
