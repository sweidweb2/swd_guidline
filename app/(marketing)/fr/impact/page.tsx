import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/impact",
  title: "Impact — swd_guidline",
  description:
    "Résultats et témoignages du SWD Guideline dans l’écosystème technologique africain.",
});

export default function FrImpactPage() {
  return (
    <MarketingPageShell
      title="Impact"
      description="Des résultats concrets et des parcours de fondateurs qui illustrent comment swd_guidline renforce l’écosystème technologique africain."
      note="Texte provisoire — à remplacer par la version française validée par SWD."
      ctas={[
        {
          href: publicPath("fr", "partners"),
          label: "Découvrir nos partenaires",
          variant: "outline",
        },
      ]}
    />
  );
}
