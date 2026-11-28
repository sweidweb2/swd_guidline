import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/about",
  title: "About swd_guidline",
  description:
    "Learn how the SWD Guideline supports founders across the continent.",
});

export default function EnAboutPage() {
  return (
    <MarketingPageShell
      title="About swd_guidline"
      description="swd_guidline brings SWD’s network, expertise and market reach to ambitious African startups building the next chapter of the digital economy."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "impact"),
          label: "See our impact",
          variant: "outline",
        },
      ]}
    />
  );
}
