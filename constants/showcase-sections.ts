export type ShowcaseSectionMeta = {
  id: string;
  index: number;
  title: string;
  description: string;
};

/**
 * Registry of section demos on /sections.
 * Add an entry here + a body in the sections explorer when you ship a new one.
 */
export const SHOWCASE_SECTIONS: ShowcaseSectionMeta[] = [
  {
    id: "inspirations-browser",
    index: 1,
    title: "Inspirations browser",
    description:
      "Link list and live first-screen preview, same body as the Inspirations page.",
  },
];
