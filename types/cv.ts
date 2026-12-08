/** CV card on /cv. */
export type CvSummary = {
  id: string;
  userId: string;
  name: string;
  jobTitle: string | null;
  sectionCount: number;
  updatedAt: string;
  /** The CV with its first few sections, for the card's mini preview. */
  preview: Cv;
};

export type CvSection = {
  id: string;
  name: string;
  /** Sanitized rich-text HTML ("" when empty). */
  body: string;
  order: number;
};

/** A CV with its sections, for the details page and exports. */
export type Cv = {
  id: string;
  userId: string;
  name: string;
  jobTitle: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  sections: CvSection[];
};
