import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/impact",
  title: "Impact — swd_guidline",
  description:
    "Outcomes and stories from the SWD Guideline across Africa’s technology ecosystem.",
});

export default function EnImpactPage() {
  return (
    <MarketingPageShell
      title="Impact"
      description="Measured outcomes and founder stories that show how swd_guidline strengthens Africa’s technology ecosystem."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "partners"),
          label: "Meet our partners",
          variant: "outline",
        },
      ]}
    />
  );
}
