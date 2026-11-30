import { Geist_Mono, Roboto } from "next/font/google";

/** App font (sans-serif) — variable weight 100–900. */
export const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
