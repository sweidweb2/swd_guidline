import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/about",
  title: "About SWD Guideline",
  description: "About SWD Guideline — internal standards and tooling.",
});

export default function EnAboutPage() {
  return (
    <MarketingPageShell
      title="About SWD Guideline"
      description="SWD Guideline is the home for SWD standards, workflows and shared tooling."
      note="Placeholder copy — replace as product content lands."
      ctas={[
        {
          href: publicPath("en", "contact"),
          label: "Contact",
          variant: "outline",
        },
      ]}
    />
  );
}
