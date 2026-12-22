"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { BrandTile } from "@/components/marketing/brand-tile";
import {
  HOME_BRANDS_INTERVAL_MS,
  type HomeBrand,
} from "@/constants/home-brands";
import { cn } from "@/lib/utils";

/** Slot spacing and look by distance from the middle (0 = centre). */
const STEP_PX = 70;
const SHIFT_PX = 18;
const SLOTS = [
  { scale: 1.22, blur: 0, opacity: 1, z: 30 },
  { scale: 0.98, blur: 0, opacity: 1, z: 20 },
  { scale: 0.86, blur: 2.5, opacity: 0.85, z: 10 },
  // Hidden slots: tiles fade out / in here, and jump ends while invisible.
  { scale: 0.72, blur: 5, opacity: 0, z: 0 },
] as const;

/** -half..half, wrapping around a column of `count` tiles. */
function wrap(value: number, count: number) {
  const half = Math.floor(count / 2);
  return ((((value + half) % count) + count) % count) - half;
}

/**
 * Position of each tile for a given tick. Moving "down" adds one slot per
 * tick; the bottom tile wraps to the top while hidden.
 */
function tileStyle(
  index: number,
  count: number,
  tick: number,
  direction: "down" | "up",
  side: "left" | "right",
): CSSProperties {
  const offset = wrap(
    index - Math.floor(count / 2) + (direction === "down" ? tick : -tick),
    count,
  );
  const distance = Math.min(Math.abs(offset), SLOTS.length - 1);
  const slot = SLOTS[distance] ?? SLOTS[SLOTS.length - 1]!;
  // Outer tiles lean towards the text, like a curved stack.
  const x = distance * SHIFT_PX * (side === "left" ? 1 : -1);
  return {
    transform: `translate(-50%, -50%) translate(${x}px, ${offset * STEP_PX}px) scale(${slot.scale})`,
    filter: slot.blur ? `blur(${slot.blur}px)` : undefined,
    opacity: slot.opacity,
    zIndex: slot.z,
  };
}

function BrandColumn({
  brands,
  tick,
  direction,
  side,
}: {
  brands: HomeBrand[];
  tick: number;
  direction: "down" | "up";
  side: "left" | "right";
}) {
  return (
    <div aria-hidden className="relative h-[26rem] w-36 shrink-0 lg:w-44">
      {brands.map((brand, index) => (
        <div
          // Each brand appears twice per column.
          key={`${brand.name}-${index}`}
          className="absolute top-1/2 left-1/2 transition-[transform,filter,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none"
          style={tileStyle(index, brands.length, tick, direction, side)}
        >
          <BrandTile brand={brand} className="size-[4.5rem] lg:size-20" />
        </div>
      ))}
    </div>
  );
}

/** Each brand once (the columns repeat them). */
function unique(brands: HomeBrand[]) {
  return [...new Map(brands.map((b) => [b.name, b])).values()];
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Two stacked logo columns around the section text (md and up). Every few
 * seconds the left column moves down one logo and the right one moves up.
 * The animation pauses while hovered, off screen, in a background tab, with
 * reduced motion, or with the pause button. Small screens get a static row.
 */
export function HomeBrandsShowcase({
  left,
  right,
  children,
}: {
  left: HomeBrand[];
  right: HomeBrand[];
  /** The section's text, shown between the columns. */
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const running = inView && !hovered && !paused && !reducedMotion;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setTick((t) => t + 1);
    }, HOME_BRANDS_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div ref={ref} className="relative">
      <div
        className="flex items-center justify-center gap-6 lg:gap-12"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        <div className="hidden md:block">
          <BrandColumn brands={left} tick={tick} direction="down" side="left" />
        </div>
        <div className="max-w-xl flex-1 py-4 text-center">{children}</div>
        <div className="hidden md:block">
          <BrandColumn brands={right} tick={tick} direction="up" side="right" />
        </div>
      </div>

      {/* Small screens: all logos in a static, wrapping row. */}
      <ul
        aria-hidden
        className="mt-8 flex flex-wrap justify-center gap-3 md:hidden"
      >
        {unique([...left, ...right]).map((brand) => (
          <li key={brand.name}>
            <BrandTile brand={brand} className="size-12" />
          </li>
        ))}
      </ul>

      {!reducedMotion ? (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? "Play logo animation" : "Pause logo animation"}
          title={paused ? "Play" : "Pause"}
          className={cn(
            "absolute right-0 bottom-0 hidden size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:inline-flex",
          )}
        >
          {paused ? (
            <PlayIcon className="size-4" />
          ) : (
            <PauseIcon className="size-4" />
          )}
        </button>
      ) : null}
    </div>
  );
}
