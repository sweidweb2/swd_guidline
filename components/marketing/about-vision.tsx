import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import crystal from "@/public/images/about-vision-crystal.jpg";

const POINTS = [
  "Every step of a client project, written down and easy to follow.",
  "Real documents, checklists and tools, not theory.",
  "Free to use, and growing with every project.",
];

const CARD =
  "rounded-3xl border border-border/70 shadow-[0_1px_2px_rgba(18,18,18,0.04),0_10px_28px_-18px_rgba(18,18,18,0.18)] dark:border-white/[0.08] dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_18px_40px_-22px_rgba(0,0,0,0.8)]";

/** About section 2: vision text card + crystal image card with a CTA. */
export function AboutVision() {
  return (
    <section
      id="our-story"
      aria-labelledby="vision-heading"
      className="w-full scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-4 sm:gap-5 md:grid-cols-[1.25fr_1fr]">
        {/* Text card */}
        <div
          className={cn(
            CARD,
            "flex flex-col justify-center bg-white/90 p-7 sm:p-10 lg:p-12 dark:bg-[#1a1a1a]",
          )}
        >
          <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            <span aria-hidden className="h-px w-5 rounded-full bg-primary" />
            Our vision
          </p>
          <h2
            id="vision-heading"
            className="mt-4 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Make great freelance work clear, calm and repeatable.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground text-pretty">
            Most freelance projects don&apos;t fail because of code. They fail
            because of unclear scope, missing documents and guesswork. We want
            every software freelancer to have one place that turns that
            guesswork into a clear path, from the first client call to the final
            delivery.
          </p>
          <ul className="mt-7 grid gap-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-foreground"
                >
                  <CheckIcon className="size-3.5" />
                </span>
                <span className="text-sm leading-relaxed text-foreground sm:text-base">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Image card with CTA at the bottom */}
        <div
          className={cn(
            CARD,
            "group relative isolate flex min-h-[26rem] flex-col justify-end overflow-hidden p-5 sm:p-6 md:min-h-0",
          )}
        >
          <Image
            src={crystal}
            alt="A floating iridescent glass crystal on a soft green and lavender background"
            fill
            sizes="(min-width: 1152px) 500px, (min-width: 768px) 44vw, 100vw"
            placeholder="blur"
            className="-z-10 object-cover object-[50%_72%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/25 to-transparent dark:from-black/45"
          />
          <div className="rounded-2xl border border-white/50 bg-white/70 p-3.5 shadow-[0_10px_30px_-12px_rgba(18,18,18,0.35)] backdrop-blur-md sm:p-4 dark:border-white/10 dark:bg-[#121212]/70">
            <p className="text-sm font-semibold text-foreground">
              Start building with clarity
            </p>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">
              Begin with client discovery, the first of the 10 steps.
            </p>
            <Link
              href={ROUTES.clientDiscovery}
              className="group/cta mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background shadow-[0_10px_24px_-10px_rgba(18,18,18,0.6)] transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-10"
            >
              Get started
              <ArrowRightIcon className="size-4 text-primary transition-transform group-hover/cta:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
