import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/about",
  title: "À propos d’swd_guidline",
  description:
    "Découvrez comment le SWD Guideline accompagne les fondateurs à travers le continent.",
});

export default function FrAboutPage() {
  return (
    <MarketingPageShell
      title="À propos d’swd_guidline"
      description="swd_guidline met le réseau, l’expertise et la portée marché du SWD au service de startups africaines ambitieuses qui construisent la suite de l’économie numérique."
      note="Texte provisoire — à remplacer par la version française validée par SWD."
      ctas={[
        {
          href: publicPath("fr", "impact"),
          label: "Voir notre impact",
          variant: "outline",
        },
      ]}
    />
  );
}
