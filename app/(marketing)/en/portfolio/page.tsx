import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/portfolio",
  title: "Portfolio — swd_guidline",
  description:
    "Explore startups supported by the SWD Guideline across cohorts, countries and sectors.",
});

export default function EnPortfolioPage() {
  return (
    <MarketingPageShell
      title="Portfolio"
      description="A living archive of ventures supported by swd_guidline — filterable by cohort, country and sector as the platform grows."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "insights"),
          label: "Read insights",
          variant: "outline",
        },
      ]}
    />
  );
}
