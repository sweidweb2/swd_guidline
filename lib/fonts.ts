import { Geist_Mono, Roboto } from "next/font/google";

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

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "optional",
});
