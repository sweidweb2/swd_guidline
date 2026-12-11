import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";

import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { geistMono, roboto } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SWD Guideline",
    template: "%s",
  },
  description: "SWD Guideline: internal guidelines and tooling.",
  icons: {
    icon: [
      { url: "/icon.png?v=wine", type: "image/png", sizes: "48x48" },
      {
        url: "/brand/logo-192-wine.png?v=wine",
        type: "image/png",
        sizes: "192x192",
      },
    ],
    apple: [
      {
        url: "/apple-icon.png?v=wine",
        type: "image/png",
        sizes: "180x180",
      },
    ],
    shortcut: ["/icon.png?v=wine"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${roboto.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <NextTopLoader
            color="var(--primary)"
            height={2}
            showSpinner={false}
          />
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
