import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

/**
 * Decorative squares on each side of the banner. Fixed positions (no
 * randomness) so server and client render the same markup.
 * col/row: grid cell; level: 0 = outline only, 1–3 = brand tint strength.
 */
type Square = { col: number; row: number; level: 0 | 1 | 2 | 3 };

const LEFT: Square[] = [
  { col: 1, row: 0, level: 0 },
  { col: 0, row: 1, level: 1 },
  { col: 2, row: 1, level: 0 },
  { col: 1, row: 2, level: 2 },
  { col: 3, row: 2, level: 0 },
  { col: 0, row: 3, level: 0 },
  { col: 2, row: 3, level: 1 },
  { col: 4, row: 3, level: 0 },
  { col: 0, row: 4, level: 3 },
  { col: 1, row: 4, level: 0 },
  { col: 3, row: 4, level: 1 },
  { col: 1, row: 5, level: 2 },
  { col: 2, row: 5, level: 0 },
  { col: 0, row: 6, level: 0 },
  { col: 3, row: 6, level: 0 },
];

const RIGHT: Square[] = [
  { col: 3, row: 0, level: 0 },
  { col: 4, row: 1, level: 1 },
  { col: 2, row: 1, level: 0 },
  { col: 3, row: 2, level: 0 },
  { col: 1, row: 2, level: 1 },
  { col: 4, row: 3, level: 2 },
  { col: 2, row: 3, level: 0 },
  { col: 0, row: 4, level: 0 },
  { col: 3, row: 4, level: 3 },
  { col: 1, row: 4, level: 0 },
  { col: 4, row: 5, level: 0 },
  { col: 2, row: 5, level: 2 },
  { col: 3, row: 6, level: 1 },
  { col: 0, row: 6, level: 0 },
];

const LEVEL_CLASS: Record<Square["level"], string> = {
  0: "border border-border bg-background/60",
  1: "bg-foreground/[0.04]",
  2: "bg-foreground/[0.07]",
  3: "bg-foreground/[0.11]",
};

function SquareField({
  squares,
  side,
}: {
  squares: Square[];
  side: "left" | "right";
}) {
  const cell = 32; // px, square 22 + gap 10
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-1/2 hidden -translate-y-1/2 sm:block",
        side === "left"
          ? "left-4 lg:left-6 [mask-image:linear-gradient(to_right,black_45%,transparent)]"
          : "right-4 lg:right-6 [mask-image:linear-gradient(to_left,black_45%,transparent)]",
      )}
      style={{ width: cell * 5, height: cell * 7 } as CSSProperties}
    >
      {squares.map(({ col, row, level }) => (
        <span
          key={`${col}-${row}`}
          className={cn(
            "absolute size-[22px] rounded-[5px]",
            LEVEL_CLASS[level],
          )}
          style={{ left: col * cell, top: row * cell }}
        />
      ))}
    </div>
  );
}

/** Home closing banner: brand gradient container with square accents. */
export function HomeCta() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div
        className={cn(
          "relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl px-6 py-10 sm:py-12",
          "border border-border bg-surface",
        )}
      >
        <SquareField squares={LEFT} side="left" />
        <SquareField squares={RIGHT} side="right" />

        <div className="relative mx-auto flex max-w-xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-foreground uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            Free guide · always growing
          </span>

          <h2
            id="cta-heading"
            className="mt-4 font-heading text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl lg:text-4xl"
          >
            <span className="block text-foreground">
              Your next client project,
            </span>
            <span className="block text-muted-foreground/70">
              already half planned.
            </span>
          </h2>

          <Link
            href={ROUTES.clientDiscovery}
            className="group mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Get started
            <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <CheckIcon aria-hidden className="size-3.5 text-primary" />
            No sign-up needed
          </p>
        </div>
      </div>
    </section>
  );
}
