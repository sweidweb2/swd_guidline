import type { CSSProperties } from "react";
import type { StaticImageData } from "next/image";

import { cn } from "@/lib/utils";
import buildBlocksInk from "@/public/images/home/build-blocks-ink.png";
import reviewAccent from "@/public/images/home/review-fine-print-accent.png";
import reviewInk from "@/public/images/home/review-fine-print-ink.png";
import untangleInk from "@/public/images/home/untangle-ink.png";

type Card = {
  ink: StaticImageData;
  accent?: StaticImageData;
  label: string;
  title: string;
  text: string;
};

const CARDS: Card[] = [
  {
    ink: untangleInk,
    label: "A person pulling a tangled line into a neat coil",
    title: "Untangle the chaos",
    text: "Turn a client's messy ideas into a clear, step-by-step plan you can actually deliver.",
  },
  {
    ink: reviewInk,
    accent: reviewAccent,
    label: "A person studying a document through a big magnifying glass",
    title: "Read the fine print",
    text: "Check every requirement, contract clause and edge case before it turns into a late-night surprise.",
  },
  {
    ink: buildBlocksInk,
    label: "Hands stacking building blocks into a small house",
    title: "Build on solid foundations",
    text: "Start from a proven structure: clear scope, the right stack and reusable pieces that fit together.",
  },
];

/** Paints a mask image in a theme color, so line art follows light/dark. */
function MaskLayer({
  image,
  color,
}: {
  image: StaticImageData;
  color: string;
}) {
  return (
    <span
      aria-hidden
      className="absolute inset-0"
      style={{
        backgroundColor: color,
        maskImage: `url(${image.src})`,
        WebkitMaskImage: `url(${image.src})`,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

/** Home section 5: three illustrated principle cards (lifecycle card style). */
export function HomePrinciples() {
  return (
    <section
      aria-labelledby="principles-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10 lg:mb-12">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Why it works
          </p>
          <h2
            id="principles-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl"
          >
            Less guessing. More shipping.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground text-pretty sm:text-base">
            Three habits that keep every freelance project calm, clear and on
            track.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
          {CARDS.map((card, index) => (
            <li key={card.title} className="flex">
              <article
                className={cn(
                  "group flex w-full flex-col rounded-2xl p-2.5",
                  "border border-border/70 bg-white/90",
                  "shadow-[0_1px_2px_rgba(18,18,18,0.04),0_10px_28px_-18px_rgba(18,18,18,0.18)]",
                  "dark:border-white/[0.08] dark:bg-[#1a1a1a]",
                  "dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_18px_40px_-22px_rgba(0,0,0,0.8)]",
                  "transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1",
                  "hover:shadow-[0_1px_2px_rgba(18,18,18,0.04),0_22px_40px_-20px_rgba(18,18,18,0.28)]",
                )}
                style={
                  {
                    "--lc-accent": "var(--primary)",
                    "--lc-pastel":
                      "color-mix(in srgb, var(--primary) 12%, white)",
                  } as CSSProperties
                }
              >
                {/* Same art panel as the lifecycle cards, tinted with the brand color. */}
                <div className="lifecycle-art principle-art relative aspect-[4/3] overflow-hidden rounded-xl">
                  <div className="lifecycle-art-grid pointer-events-none absolute inset-0" />
                  <div
                    role="img"
                    aria-label={card.label}
                    className="absolute inset-5 transition-transform duration-500 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.03] sm:inset-6"
                  >
                    {card.accent ? (
                      <MaskLayer image={card.accent} color="var(--primary)" />
                    ) : null}
                    <MaskLayer image={card.ink} color="var(--foreground)" />
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-1.5 px-2 pt-4 pb-2">
                  <span className="lifecycle-step flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.14em] uppercase">
                    <span
                      aria-hidden
                      className="h-px w-4 rounded-full bg-primary"
                    />
                    Habit {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-heading text-base leading-snug font-semibold tracking-tight text-foreground sm:text-lg">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.text}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
