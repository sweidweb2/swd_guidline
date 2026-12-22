import { HomeBrands } from "@/components/marketing/home-brands";
import { HomeCta } from "@/components/marketing/home-cta";
import { HomeHero } from "@/components/marketing/home-hero";
import { HomeMindset } from "@/components/marketing/home-mindset";
import { HomeNiches } from "@/components/marketing/home-niches";
import { HomePrinciples } from "@/components/marketing/home-principles";
import { HomeTools } from "@/components/marketing/home-tools";
import { ProjectLifecycle } from "@/components/marketing/project-lifecycle";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/",
  title: "SWD Guideline",
  description:
    "Guidelines, resources, tools, and workflows for freelancers. Clarity from brief to delivery.",
});

export default function HomePage() {
  return (
    <main className="flex w-full flex-1 flex-col">
      <HomeHero />
      <ProjectLifecycle />
      <HomeMindset />
      <HomeNiches />
      <HomeTools />
      <HomeBrands />
      <HomePrinciples />
      <HomeCta />
    </main>
  );
}
