export type Standard = {
  id: string;
  parentId: string | null;
  name: string;
  /** One of STANDARD_PLATFORMS (key), or null. */
  platform: string | null;
  /** Estimated effort, free text (e.g. "20 – 40 hours"). */
  hoursRange: string | null;
  note: string | null;
};

/** A standard with its children, for the hierarchical list. */
export type StandardNode = Standard & {
  depth: number;
  children: StandardNode[];
};
