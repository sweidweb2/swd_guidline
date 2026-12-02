import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("portfolio"),
  title: "My portfolio",
  description: "Projects built with SWD Guideline.",
});

/** Public portfolio page — intentionally empty for now. */
export default function PortfolioPage() {
  return (
    <main className="flex w-full flex-1 flex-col">
      <h1 className="sr-only">My portfolio</h1>
    </main>
  );
}
