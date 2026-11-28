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
  {
    id: "placeholder-hero",
    index: 2,
    title: "Hero strip",
    description:
      "Dummy hero block for layout testing. Replace with a real section later.",
  },
  {
    id: "placeholder-features",
    index: 3,
    title: "Feature row",
    description: "Dummy three-up feature row with static placeholder content.",
  },
];
