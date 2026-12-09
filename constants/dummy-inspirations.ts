import type { Inspiration } from "@/types/inspiration";

/** Static dummy list for section gallery demos (not DB-backed). */
export const DUMMY_INSPIRATIONS: Inspiration[] = [
  {
    id: "etkan",
    title: "Etkan",
    url: "https://etkan.org",
    category: "Portfolio",
    embeds: false,
  },
  {
    id: "original-iq",
    title: "Original IQ",
    url: "https://original-iq.com",
    category: "Product",
    embeds: false,
  },
  {
    id: "example",
    title: "Example Corp",
    url: "https://example.com",
    category: "Reference",
    embeds: true,
  },
  {
    id: "cern",
    title: "First Website",
    url: "https://info.cern.ch",
    category: "History",
    embeds: true,
  },
];
