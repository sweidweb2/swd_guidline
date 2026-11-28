import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/",
  title: "swd_guidline — SWD Guideline",
  description:
    "SWD’s programme supporting African technology ventures through acceleration, ecosystem access and market visibility.",
});

export default function EnHomePage() {
  return (
    <MarketingPageShell
      title="SWD Guideline"
      description="A SWD initiative helping African technology ventures grow through acceleration, ecosystem access and market visibility."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "programme"),
          label: "Explore the programme",
        },
        {
          href: publicPath("en", "apply"),
          label: "Register interest",
          variant: "outline",
        },
      ]}
    />
  );
}
