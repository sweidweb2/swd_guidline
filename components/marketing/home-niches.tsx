import Link from "next/link";
import {
  ArrowRightIcon,
  BookOpenIcon,
  DatabaseIcon,
  LayoutTemplateIcon,
  SparklesIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { publicPath } from "@/constants/routes";
import marbleProfessionals from "@/public/images/home/marble-professionals.png";

import { FadeInImage } from "./fade-in-image";

const NICHES = [
  "Healthcare",
  "Construction",
  "Business & finance",
  "E-commerce",
  "Education",
  "Real estate",
];

const RESOURCES = [
  {
    icon: LayoutTemplateIcon,
    title: "Components",
    text: "Ready-made sections and UI patterns that fit each niche.",
  },
  {
    icon: DatabaseIcon,
    title: "Data",
    text: "Typical entities, fields and sample data to model the app.",
  },
  {
    icon: BookOpenIcon,
    title: "Resources",
    text: "Docs, checklists and references for the niche's rules.",
  },
  {
    icon: SparklesIcon,
    title: "Inspirations",
    text: "Real products in the same niche to learn from.",
  },
];

/** Home section 4: niche resources text left, image right (stacked on mobile). */
export function HomeNiches() {
  return (
    <section
      aria-labelledby="niches-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-10 lg:gap-16">
        <div className="relative mx-auto w-full max-w-md md:order-last md:max-w-none">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[6%] top-[12%] bottom-0 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_20%,transparent),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_13%,transparent),transparent)]"
          />
          <FadeInImage
            src={marbleProfessionals}
            alt="Three marble statues in discussion: a doctor with a stethoscope, an engineer with blueprints and a businessman"
            sizes="(min-width: 1024px) 560px, (min-width: 768px) 45vw, 90vw"
            className="relative h-auto w-full [mask-image:linear-gradient(to_bottom,black_80%,transparent)] drop-shadow-[0_24px_30px_rgba(18,18,18,0.12)] dark:drop-shadow-[0_24px_30px_rgba(0,0,0,0.5)]"
          />
        </div>

        <div className="min-w-0 text-center md:text-left">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Every niche
          </p>
          <h2
            id="niches-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
          >
            The right resources for every industry you build for.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
            A clinic, a construction company and a finance startup need very
            different apps. This guide groups its resources by niche, so you
            start every project with what that industry actually needs.
          </p>

          <ul
            aria-label="Example niches"
            className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start"
          >
            {NICHES.map((niche) => (
              <li
                key={niche}
                className="rounded-full border border-border/80 bg-background/70 px-3 py-1 text-sm text-foreground dark:border-white/10"
              >
                {niche}
              </li>
            ))}
            <li className="px-1 py-1 text-sm text-muted-foreground">
              and more
            </li>
          </ul>

          <ul className="mt-6 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
            {RESOURCES.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/70 p-3.5 dark:border-white/[0.08] dark:bg-[#1a1a1a]"
              >
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-foreground"
                >
                  <Icon className="size-4.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex justify-center md:justify-start">
            <Button
              asChild
              className="min-h-11 w-full sm:min-h-10 sm:w-auto sm:px-5"
            >
              <Link href={publicPath("sections")}>
                Explore sections
                <ArrowRightIcon />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
