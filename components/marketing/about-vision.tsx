import Image from "next/image";
import { CheckIcon } from "lucide-react";

import crystal from "@/public/images/about-vision-crystal.webp";

const POINTS = [
  "Every step of a client project, written down and easy to follow.",
  "Real documents, checklists and tools, not theory.",
  "Free to use, and growing with every project.",
];

/** About section 2: one wide card, vision copy on the left, crystal scene on the right. */
export function AboutVision() {
  return (
    <section
      id="our-story"
      aria-labelledby="vision-heading"
      className="w-full scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="relative isolate mx-auto flex w-full max-w-7xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-[#f7f6fd] shadow-[0_30px_70px_-30px_rgba(108,99,200,0.35)] xl:block xl:min-h-[34rem] dark:border-white/[0.08] dark:bg-card dark:shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
        {/* scene: fills the card on md+, sits under the copy on phones */}
        <div className="relative order-2 aspect-[4/3] w-full sm:aspect-[16/9] lg:aspect-[2/1] xl:absolute xl:inset-0 xl:aspect-auto">
          <Image
            src={crystal}
            alt="A floating iridescent glass crystal circled by a ring and bubbles, above a white podium on soft lavender hills"
            fill
            placeholder="blur"
            sizes="(min-width: 1280px) 1280px, 100vw"
            className="object-cover object-[88%_50%] sm:object-[90%_50%] xl:object-right dark:brightness-[0.55] dark:saturate-[0.9]"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#f7f6fd] to-transparent xl:hidden dark:from-card"
          />
          <div
            aria-hidden
            className="absolute inset-0 hidden bg-[linear-gradient(90deg,var(--card)_0%,color-mix(in_srgb,var(--card)_85%,transparent)_40%,transparent_65%)] xl:dark:block"
          />
        </div>

        <div className="relative z-10 order-1 flex max-w-2xl flex-col justify-center p-7 sm:p-10 xl:min-h-[34rem] xl:w-[54%] xl:max-w-none xl:p-16">
          <p className="inline-flex w-fit items-center gap-3 rounded-full bg-[#1d9a52]/10 px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-[#1d8f4e] uppercase dark:bg-primary/10 dark:text-primary">
            <span aria-hidden className="h-px w-5 bg-current" />
            Our vision
          </p>
          <h2
            id="vision-heading"
            className="mt-5 font-heading text-3xl leading-[1.1] font-bold tracking-tight text-balance text-[#141a2a] sm:text-4xl lg:text-5xl dark:text-foreground"
          >
            Make great freelance work clear, calm and repeatable.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-pretty text-[#4a5163] lg:text-lg dark:text-muted-foreground">
            Most freelance projects don&apos;t fail because of code. They fail
            because of unclear scope, missing documents and guesswork. We want
            every software freelancer to have one place that turns that
            guesswork into a clear path, from the first client call to the final
            delivery.
          </p>
          <ul className="mt-7 grid gap-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#1d9a52]/12 text-[#1d8f4e] dark:bg-primary/15 dark:text-primary"
                >
                  <CheckIcon className="size-4" strokeWidth={2.5} />
                </span>
                <span className="text-sm leading-relaxed text-[#2f3647] sm:text-base dark:text-foreground">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
