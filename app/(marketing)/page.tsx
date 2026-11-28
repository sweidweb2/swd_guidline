import { HomeHero } from "@/components/marketing/home-hero";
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
    </main>
  );
}
