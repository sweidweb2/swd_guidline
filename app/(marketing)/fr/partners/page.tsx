import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/partners",
  title: "Partenaires — swd_guidline",
  description:
    "Organisations qui collaborent avec le SWD Guideline pour soutenir les fondateurs africains.",
});

export default function FrPartnersPage() {
  return (
    <MarketingPageShell
      title="Partenaires"
      description="Des acteurs de l’écosystème qui aident swd_guidline à ouvrir des portes — mentorat, marchés, capital et médias."
      note="Texte provisoire — à remplacer par la version française validée par SWD."
      ctas={[
        {
          href: publicPath("fr", "contact"),
          label: "Devenir partenaire",
          variant: "outline",
        },
      ]}
    />
  );
}
