import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/",
  title: "SWD Guideline",
  description: "SWD Guideline — guidelines et outils internes.",
});

export default function FrHomePage() {
  return (
    <MarketingPageShell
      title="SWD Guideline"
      description="Guidelines et outils internes pour l’équipe SWD."
      note="Texte provisoire — à remplacer au fur et à mesure."
      ctas={[
        {
          href: publicPath("fr", "about"),
          label: "À propos",
        },
        {
          href: publicPath("fr", "contact"),
          label: "Contact",
          variant: "outline",
        },
      ]}
    />
  );
}
