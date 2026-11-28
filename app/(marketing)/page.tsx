import { HomeHero } from "@/components/marketing/home-hero";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: "/",
  title: "SWD Guideline",
  description:
    "Guidelines, resources, tools, and workflows for freelancers — clarity from brief to delivery.",
});

export default function HomePage() {
  return <HomeHero />;
}
