import { MarketingPageShell } from "@/components/marketing/page-shell";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/",
  title: "SWD Guideline",
  description: "SWD Guideline — internal guidelines and tooling.",
});

export default function HomePage() {
  return (
    <MarketingPageShell
      title="SWD Guideline"
      description="Internal guidelines and tooling for the SWD team."
      note="Placeholder home — more pages come later."
    />
  );
}
