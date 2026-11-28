import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/",
  title: "SWD Guideline",
  description: "SWD Guideline — internal guidelines and tooling.",
});

export default function EnHomePage() {
  return (
    <MarketingPageShell
      title="SWD Guideline"
      description="Internal guidelines and tooling for the SWD team."
      note="Placeholder copy — replace as product content lands."
      ctas={[
        {
          href: publicPath("en", "about"),
          label: "About",
        },
        {
          href: publicPath("en", "contact"),
          label: "Contact",
          variant: "outline",
        },
      ]}
    />
  );
}
