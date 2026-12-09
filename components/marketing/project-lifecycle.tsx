import type { ComponentType, CSSProperties } from "react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

import {
  IllustDeployment,
  IllustDesign,
  IllustDiscover,
  IllustImplementation,
  IllustMaintenance,
  IllustPlanning,
  IllustPricing,
  IllustScope,
  IllustSetup,
  IllustTesting,
} from "./lifecycle-illustrations";

type Step = {
  step: number;
  title: string;
  description: string;
  pastel: string;
  accent: string;
  Illustration: ComponentType<{ className?: string }>;
  /** Details page for this step, when it exists. */
  href?: string;
};

const STEPS: Step[] = [
  {
    step: 1,
    title: "Client discover",
    description: "Listen, research, and map what the client actually needs.",
    pastel: "#E3F4F8",
    accent: "#4FA8C0", // cyan
    Illustration: IllustDiscover,
    href: ROUTES.clientDiscovery,
  },
  {
    step: 2,
    title: "Scope definition",
    description: "Lock deliverables, boundaries, and success criteria.",
    pastel: "#F5EBE0",
    accent: "#A68B6A", // taupe
    Illustration: IllustScope,
    href: ROUTES.scopeDefinition,
  },
  {
    step: 3,
    title: "Pricing",
    description: "Price the work with clear packages and assumptions.",
    pastel: "#E5F6EC",
    accent: "#3FA876", // mint
    Illustration: IllustPricing,
    href: ROUTES.pricingGuide,
  },
  {
    step: 4,
    title: "UI / UX design",
    description: "Shape flows, screens, and a coherent visual system.",
    pastel: "#FCEEF2",
    accent: "#C47890", // rose
    Illustration: IllustDesign,
  },
  {
    step: 5,
    title: "Technical planning",
    description: "Architecture, stack choices, and risk before code.",
    pastel: "#ECEFF8",
    accent: "#6B7DB3", // slate indigo
    Illustration: IllustPlanning,
  },
  {
    step: 6,
    title: "Development setup",
    description: "Repos, tooling, and environments, ready to build.",
    pastel: "#FFF1E0",
    accent: "#D49A4A", // amber
    Illustration: IllustSetup,
  },
  {
    step: 7,
    title: "Implementation",
    description: "Ship features in focused slices with clean handoffs.",
    pastel: "#E0F5F5",
    accent: "#3A9E9E", // teal
    Illustration: IllustImplementation,
  },
  {
    step: 8,
    title: "Testing & QA",
    description: "Catch regressions early; prove the product holds up.",
    pastel: "#FFE9E2",
    accent: "#E07A5F", // coral
    Illustration: IllustTesting,
  },
  {
    step: 9,
    title: "Deployment",
    description:
      "Launch safely with monitoring, rollback, and a go-live checklist.",
    pastel: "#EAF7E4",
    accent: "#62B84A", // leaf lime
    Illustration: IllustDeployment,
  },
  {
    step: 10,
    title: "Maintenance & care",
    description: "Iterate, support, and keep the system healthy over time.",
    pastel: "#FFF6D6",
    accent: "#C9A227", // mustard
    Illustration: IllustMaintenance,
  },
];

function LifecycleCard({
  step,
  title,
  description,
  pastel,
  accent,
  Illustration,
  href,
  index,
}: Step & { index: number }) {
  return (
    <article
      className={cn(
        "lifecycle-card group relative flex items-center gap-3.5 rounded-2xl p-2.5",
        "sm:flex-col sm:items-stretch sm:gap-0",
        "border border-border/70 bg-white/90",
        "shadow-[0_1px_2px_rgba(18,18,18,0.04),0_10px_28px_-18px_rgba(18,18,18,0.18)]",
        "dark:border-white/[0.08] dark:bg-[#1a1a1a]",
        "dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_18px_40px_-22px_rgba(0,0,0,0.8)]",
        "transition-[transform,box-shadow,border-color] duration-300 ease-out",
        "hover:-translate-y-1 hover:border-[color:var(--lc-accent)]/40",
        "hover:shadow-[0_1px_2px_rgba(18,18,18,0.04),0_22px_40px_-20px_rgba(18,18,18,0.28)]",
        "dark:hover:border-white/[0.16]",
        href && "cursor-pointer focus-within:ring-3 focus-within:ring-ring/50",
      )}
      style={
        {
          animationDelay: `${80 + index * 45}ms`,
          "--lc-pastel": pastel,
          "--lc-accent": accent,
        } as CSSProperties
      }
    >
      <div
        className={cn(
          "lifecycle-art relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl",
          "sm:aspect-[5/3] sm:size-auto sm:w-full",
        )}
      >
        <div className="lifecycle-art-grid pointer-events-none absolute inset-0" />
        {/* Soft glow via a radial gradient: same look as filter blur, no per-card blur pass. */}
        <div
          className="pointer-events-none absolute -top-14 -right-14 size-40 opacity-30 dark:opacity-25"
          style={{
            background: `radial-gradient(closest-side, ${accent}, transparent)`,
          }}
        />
        <Illustration className="lifecycle-illust relative z-[1] h-[86%] w-[86%] transition-transform duration-500 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.05] sm:h-[80%] sm:w-[80%]" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1.5 sm:px-2 sm:pt-3.5 sm:pb-2">
        <span className="lifecycle-step flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.14em] uppercase">
          <span
            aria-hidden
            className="h-px w-4 rounded-full"
            style={{ background: accent }}
          />
          Step {String(step).padStart(2, "0")}
        </span>
        <h3 className="font-heading text-base leading-snug font-semibold tracking-tight text-foreground">
          {href ? (
            <Link
              href={href}
              className="outline-none after:absolute after:inset-0 after:z-10 after:rounded-2xl after:content-['']"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </article>
  );
}

export function ProjectLifecycle() {
  return (
    <section
      aria-labelledby="lifecycle-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-24"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10 lg:mb-12">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            From brief to care
          </p>
          <h2
            id="lifecycle-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl"
          >
            The project lifecycle
          </h2>
          <p className="mt-3 text-sm text-muted-foreground text-pretty sm:text-base">
            Ten stages freelancers move through, with clarity at every handoff.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
          {STEPS.map((step, index) => (
            <li key={step.step} className="flex">
              <LifecycleCard {...step} index={index} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
