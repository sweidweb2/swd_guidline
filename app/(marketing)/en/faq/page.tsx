import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/faq",
  title: "FAQ — swd_guidline",
  description:
    "Frequently asked questions about the SWD Guideline.",
});

export default function EnFaqPage() {
  return (
    <MarketingPageShell
      title="FAQ"
      description="Answers to common questions about eligibility, timelines and how swd_guidline works with founders and partners."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "apply"),
          label: "Register interest",
        },
      ]}
    />
  );
}
