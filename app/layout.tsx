import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { geistMono, ibmPlexSansArabic, roboto } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SWD Guideline",
    template: "%s",
  },
  description: "SWD Guideline: internal guidelines and tooling.",
  // Admin-only app: keep every page out of search engines.
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/icon.png?v=pen", type: "image/png", sizes: "48x48" },
      {
        url: "/brand/logo-pen-192.png?v=pen",
        type: "image/png",
        sizes: "192x192",
      },
    ],
    apple: [
      {
        url: "/apple-icon.png?v=pen",
        type: "image/png",
        sizes: "180x180",
      },
    ],
    shortcut: ["/icon.png?v=pen"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${roboto.variable} ${ibmPlexSansArabic.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <NextTopLoader color="#0b8457" height={2} showSpinner={false} />
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
