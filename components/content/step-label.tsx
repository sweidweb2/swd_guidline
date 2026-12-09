import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/** "— STEP 01" label in the lifecycle step's accent color. */
export function StepLabel({
  step,
  accent,
  className,
}: {
  step: number;
  accent: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "lifecycle-step flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase",
        className,
      )}
      style={{ "--lc-accent": accent } as CSSProperties}
    >
      <span
        aria-hidden
        className="h-px w-5 rounded-full"
        style={{ background: accent }}
      />
      Step {String(step).padStart(2, "0")}
    </p>
  );
}
