import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "en",
  path: "/partners",
  title: "Partners — swd_guidline",
  description:
    "Organisations collaborating with the SWD Guideline to support African founders.",
});

export default function EnPartnersPage() {
  return (
    <MarketingPageShell
      title="Partners"
      description="Ecosystem collaborators who help swd_guidline open doors — from mentorship and markets to capital and media."
      note="Placeholder copy — replace with SWD-approved English when supplied."
      ctas={[
        {
          href: publicPath("en", "contact"),
          label: "Partner with us",
          variant: "outline",
        },
      ]}
    />
  );
}
