import { MarketingPageShell } from "@/components/marketing/page-shell";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  locale: "fr",
  path: "/about",
  title: "À propos de SWD Guideline",
  description: "À propos de SWD Guideline — standards et outils internes.",
});

export default function FrAboutPage() {
  return (
    <MarketingPageShell
      title="À propos de SWD Guideline"
      description="SWD Guideline regroupe les standards, workflows et outils partagés de SWD."
      note="Texte provisoire — à remplacer au fur et à mesure."
      ctas={[
        {
          href: publicPath("fr", "contact"),
          label: "Contact",
          variant: "outline",
        },
      ]}
    />
  );
}
