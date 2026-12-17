import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

/**
 * Board-style hero doodles — one absolute SVG in a fixed 900×360
 * coordinate system. Paths are stroke-only marker lines (never filled).
 *
 * Measured against the live layout (lg, 900px column, no eyebrow):
 *   Freelance  ~x142–466  y0–94
 *   stick.     ~x436–599  y83–177
 *   button     ~x329–571  y292–340
 */
function HeroDoodles() {
  return (
    <svg
      className="hero-doodles pointer-events-none absolute top-0 left-0 z-0 hidden overflow-visible lg:block"
      viewBox="0 0 900 360"
      width={900}
      height={360}
      fill="none"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Cloud: OPEN scallops above "Freelance" — no bottom */}
      <path
        className="hero-draw"
        pathLength={1}
        stroke="var(--primary)"
        d="
          M128 -8
          C118 -26 132 -40 162 -40
          C148 -54 154 -70 180 -68 C193 -68 200 -60 202 -50
          C216 -70 246 -72 264 -46
          C282 -76 320 -80 334 -50
          C352 -68 386 -66 384 -36
          C398 -46 420 -44 418 -22
          C430 -28 448 -26 446 -10
        "
      />

      {/* Double underline under "stick" (accent); second stroke scribbles up to meet the first */}
      <path
        className="hero-draw-delay"
        pathLength={1}
        stroke="var(--primary)"
        d="M440 170 C510 160 560 162 605 170"
      />
      <path
        className="hero-draw-delay"
        pathLength={1}
        stroke="var(--primary)"
        d="M475 195 C535 178 580 172 605 170"
      />

      {/* Arrow: cloud left → tip ~15px before button */}
      <path
        className="hero-draw-arrow"
        pathLength={1}
        stroke="var(--muted-foreground)"
        d="M128 10 C40 52 -45 132 20 207 C70 282 195 320 312 310"
      />
      {/* Open chevron — two strokes, not a filled triangle */}
      <path
        className="hero-draw-arrow"
        pathLength={1}
        stroke="var(--muted-foreground)"
        d="M288 292 L312 310 L296 330"
      />
    </svg>
  );
}

export function HomeHero() {
  return (
    <section className="relative flex w-full flex-col items-center overflow-x-clip px-4 pt-16 pb-12 sm:px-6 sm:pt-20 sm:pb-14 lg:overflow-visible lg:pt-24 lg:pb-16">
      <div className="hero relative mx-auto w-full max-w-[900px] lg:w-[900px]">
        <HeroDoodles />

        <div className="relative z-10 flex flex-col items-center text-center">
          <h1 className="font-heading max-w-[16ch] text-4xl leading-[1.2] font-semibold tracking-tight text-balance text-foreground sm:text-5xl md:text-6xl lg:text-[4.5rem] lg:leading-[1.15]">
            Freelance systems that stick.
          </h1>

          <p className="hero-fade-delay mt-5 max-w-md text-base text-muted-foreground text-pretty sm:mt-6 sm:text-lg">
            Guidelines, resources, tools, and workflows so freelancers work with
            clarity from brief to delivery.
          </p>

          <div className="hero-fade-cta mt-8 sm:mt-10">
            <Button
              size="lg"
              className="min-h-12 rounded-full px-8 text-base"
              asChild
            >
              <Link href={ROUTES.login}>Start with the playbook</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
