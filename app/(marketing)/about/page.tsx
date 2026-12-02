import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { publicPath, ROUTES } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import aboutHero from "@/public/images/about-hero.png";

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
        className="relative w-full overflow-hidden px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:pt-20"
      >
        {/* brand glow behind the headline */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-[28rem] max-w-4xl bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_18%,transparent),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_10%,transparent),transparent)]"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-foreground uppercase shadow-sm backdrop-blur dark:border-white/10">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            About SWD Guideline
          </span>

          <h1
            id="about-heading"
            className="mt-5 font-heading text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            <span className="text-foreground">The complete </span>
            <span className="relative inline-block whitespace-nowrap text-foreground">
              freelance guide
              <svg
                aria-hidden
                viewBox="0 0 120 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full overflow-visible"
                fill="none"
              >
                <path
                  d="M3 9 C 30 3, 62 3, 90 6 S 112 9, 117 5"
                  stroke="var(--primary)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="block text-muted-foreground/70">
              from first call to final delivery.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
            A practical, A to Z guide for software freelancers. It blends the
            thinking of a philosopher with the discipline of an engineer: ask
            the right questions, agree on a clear scope, pick the right tools,
            and ship work your clients love.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button
              asChild
              className="min-h-11 w-full sm:min-h-10 sm:w-auto sm:px-5"
            >
              <Link href={ROUTES.clientDiscovery}>
                Start the journey
                <ArrowRightIcon />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-11 w-full sm:min-h-10 sm:w-auto sm:px-5"
            >
              <Link href={`${ROUTES.home}#lifecycle-heading`}>
                See the 10 steps
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto mt-10 w-full max-w-6xl sm:mt-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[10%] top-[15%] bottom-[5%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_16%,transparent),transparent)] blur-3xl dark:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_10%,transparent),transparent)]"
          />
          <Image
            src={aboutHero}
            alt="Illustrated journey: a marble statue beside Philosophy and Engineering books, a stone path with plan, code, team and launch steps leading to an arch with a flag, and the SWD Guideline app showing Plan, Build and Deliver"
            priority
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="relative h-auto w-full mask-b-from-85% dark:brightness-[0.92]"
          />
        </div>
      </section>
    </main>
  );
}
