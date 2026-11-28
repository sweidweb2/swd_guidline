import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/faq",
  title: "FAQ — swd_guidline",
  description:
    "Questions fréquentes sur le SWD Guideline.",
});

export default function FrFaqPage() {
  return (
    <MarketingPageShell
      title="FAQ"
      description="Réponses aux questions courantes sur l’éligibilité, le calendrier et le fonctionnement d’swd_guidline avec les fondateurs et les partenaires."
      note="Texte provisoire — à remplacer par la version française validée par SWD."
      ctas={[
        {
          href: publicPath("fr", "apply"),
          label: "Manifestez votre intérêt",
        },
      ]}
    />
  );
}
