export type Standard = {
  id: string;
  parentId: string | null;
  name: string;
  platform: string | null;
  priceRange: string | null;
  note: string | null;
};

/** A standard with its children, for the hierarchical list. */
export type StandardNode = Standard & {
  depth: number;
  children: StandardNode[];
};
