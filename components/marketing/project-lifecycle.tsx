import type { ComponentType, CSSProperties } from "react";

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
};

const STEPS: Step[] = [
  {
    step: 1,
    title: "Client discover",
    description: "Listen, research, and map what the client actually needs.",
    pastel: "#E3F4F8",
    accent: "#4FA8C0", // cyan
    Illustration: IllustDiscover,
  },
  {
    step: 2,
    title: "Scope definition",
    description: "Lock deliverables, boundaries, and success criteria.",
    pastel: "#F5EBE0",
    accent: "#A68B6A", // taupe
    Illustration: IllustScope,
  },
  {
    step: 3,
    title: "Pricing",
    description: "Price the work with clear packages and assumptions.",
    pastel: "#E5F6EC",
    accent: "#3FA876", // mint
    Illustration: IllustPricing,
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
  index,
}: Step & { index: number }) {
  return (
    <article
      className={cn(
        "lifecycle-card group relative flex flex-col overflow-hidden rounded-2xl",
        "border border-border/80 bg-white/85",
        "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_12px_32px_-16px_rgba(18,18,18,0.14)]",
        "dark:border-white/[0.09] dark:bg-[#1a1a1a]",
        "dark:shadow-[0_1px_0_rgba(255,255,255,0.05)_inset,0_18px_40px_-20px_rgba(0,0,0,0.8)]",
        "transition-[transform,box-shadow] duration-300 ease-out",
        "hover:-translate-y-1",
        "hover:shadow-[0_1px_0_rgba(255,255,255,0.85)_inset,0_20px_40px_-16px_rgba(18,18,18,0.2)]",
        "dark:hover:border-white/[0.14]",
        "dark:hover:shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_24px_48px_-18px_rgba(0,0,0,0.85)]",
      )}
      style={
        {
          animationDelay: `${80 + index * 45}ms`,
          "--lc-pastel": pastel,
          "--lc-accent": accent,
        } as CSSProperties
      }
    >
      <div className="lifecycle-art relative flex aspect-[5/3] items-center justify-center overflow-hidden p-3 sm:p-3.5">
        <div className="lifecycle-art-grid pointer-events-none absolute inset-0" />
        {/* Soft glow via a radial gradient: same look as filter blur, no per-card blur pass. */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 size-44 opacity-25 dark:opacity-35"
          style={{
            background: `radial-gradient(closest-side, ${accent}, transparent)`,
          }}
        />
        <div className="lifecycle-art-stage relative z-[1] flex h-full w-full items-center justify-center rounded-xl">
          <Illustration className="lifecycle-illust h-[88%] w-[88%] transition-transform duration-500 ease-out group-hover:scale-[1.04] group-hover:-translate-y-0.5" />
        </div>

        <span
          className={cn(
            "absolute top-3 left-3 z-[2] flex size-8 items-center justify-center rounded-full",
            "text-xs font-semibold tracking-tight text-white shadow-sm",
            "ring-2 ring-white/50 dark:ring-black/30",
            "sm:size-9 sm:text-sm",
          )}
          style={{ background: accent }}
        >
          {String(step).padStart(2, "0")}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-4 pt-1 pb-4 sm:px-5 sm:pb-5">
        <h3 className="font-heading text-base font-semibold tracking-tight text-foreground sm:text-[1.05rem]">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {STEPS.map((step, index) => (
            <LifecycleCard key={step.step} {...step} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
