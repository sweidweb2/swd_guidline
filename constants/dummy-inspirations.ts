import type { Inspiration } from "@/types/inspiration";

/** Static dummy list for section gallery demos (not DB-backed). */
export const DUMMY_INSPIRATIONS: Inspiration[] = [
  {
    id: "etkan",
    title: "Etkan",
    url: "https://etkan.org",
    description: "Portfolio site, first-screen design preview.",
    category: "Portfolio",
    embeds: false,
  },
  {
    id: "original-iq",
    title: "Original IQ",
    url: "https://original-iq.com",
    description: "Product marketing surface.",
    category: "Product",
    embeds: false,
  },
  {
    id: "example",
    title: "Example Corp",
    url: "https://example.com",
    description: "Minimal placeholder that embeds reliably.",
    category: "Reference",
    embeds: true,
  },
  {
    id: "cern",
    title: "First Website",
    url: "https://info.cern.ch",
    description: "The original WWW page.",
    category: "History",
    embeds: true,
  },
];
