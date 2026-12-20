import { Geist_Mono, IBM_Plex_Sans_Arabic, Roboto } from "next/font/google";

/**
 * App font (sans-serif) — variable weight 100–900.
 * `optional`: preloaded, and used if it arrives within the first ~100ms
 * (almost always, and from cache after the first visit); otherwise that view
 * keeps the metric-matched fallback instead of swapping text mid-read, so
 * headings never re-flow (the About page shifted 0.03 with `swap`).
 */
export const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  display: "optional",
});

/**
 * Arabic letters (Roboto has none). Listed first in the font stacks: its
 * files cover Arabic characters only (unicode-range), so English falls
 * through to Roboto. No fallback face (it would be Arial for every
 * character, English included). Not preloaded: the files download only on
 * pages that show Arabic text.
 */
export const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  preload: false,
  adjustFontFallback: false,
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "optional",
});
