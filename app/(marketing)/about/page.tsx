import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { AboutFooterLandscape } from "@/components/marketing/about-footer-landscape";
import { AboutMission } from "@/components/marketing/about-mission";
import { AboutVision } from "@/components/marketing/about-vision";
import { Button } from "@/components/ui/button";
import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import aboutHero from "@/public/images/about-hero-path.webp";

export const metadata = buildMarketingMetadata({
  path: publicPath("about"),
  title: "About",
  description:
    "SWD Guideline is a practical, A to Z guide for software freelancers: plan, build and deliver client projects with confidence.",
});

export default function AboutPage() {
  return (
    <main className="flex w-full flex-1 flex-col">
      <section
        aria-labelledby="about-heading"
        className="relative isolate mb-12 flex w-full sm:mb-16 lg:mb-24 flex-col overflow-hidden bg-[#cfcdf6] dark:bg-none lg:block"
      >
        {/* scene: full-bleed on desktop, stacked under the text on small screens */}
        <div className="relative order-2 aspect-[4/3] w-full sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto">
          <Image
            src={aboutHero}
            alt="A marble statue beside a stone path climbing a green hill, with code, team and launch badges along the way, leading to an arch with a green flag"
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            className="object-cover object-[78%_50%] lg:object-[70%_50%] dark:brightness-[0.62] dark:saturate-[0.85]"
          />
          {/* blend the scene into the page and keep the copy readable */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#d0cef6] to-transparent lg:hidden dark:from-background"
          />
          <div
            aria-hidden
            className="absolute inset-0 hidden bg-[linear-gradient(90deg,color-mix(in_srgb,var(--background)_92%,transparent)_0%,color-mix(in_srgb,var(--background)_60%,transparent)_38%,transparent_62%)] lg:dark:block"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent"
          />
        </div>

        <div className="relative z-10 order-1 mx-auto flex w-full max-w-7xl items-center px-4 pt-12 pb-8 sm:px-6 sm:pt-16 lg:min-h-[clamp(560px,52vw,760px)] lg:px-10 lg:py-20">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-3 rounded-full border border-border bg-background/70 px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-[color:var(--link)] uppercase backdrop-blur">
              <span aria-hidden className="h-px w-6 bg-current" />
              About us
            </span>

            <h1
              id="about-heading"
              className="mt-6 font-heading text-4xl leading-[1.08] font-bold tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl"
            >
              Building with purpose.
              <span className="block">Growing through</span>
              <span className="block text-[color:var(--link)]">
                experience.
              </span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
              A journey of continuous learning, innovation, and delivering real
              value.
            </p>

            <Button
              asChild
              className="mt-8 min-h-12 rounded-full px-7 text-base"
            >
              <Link href="#our-story">
                Our Story
                <ArrowRightIcon />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <AboutVision />
      <AboutMission />
      {/* Last element: sits on top of the footer. */}
      <AboutFooterLandscape />
    </main>
  );
}
