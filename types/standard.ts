export type Standard = {
  id: string;
  parentId: string | null;
  name: string;
  /** One of STANDARD_PLATFORMS (key), or null. */
  platform: string | null;
  /** Single estimate in hours (null when a range or nothing is set). */
  hours: number | null;
  /** Range estimate: both set, min < max, or both null. */
  minHours: number | null;
  maxHours: number | null;
  note: string | null;
};

/** A standard with its children, for the hierarchical list. */
export type StandardNode = Standard & {
  depth: number;
  children: StandardNode[];
};
