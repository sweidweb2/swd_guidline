"use client";

import { EyeIcon, PencilLineIcon } from "lucide-react";

import { useViewMode } from "@/components/content/view-mode";
import type { ViewMode } from "@/constants/view-mode";
import { cn } from "@/lib/utils";

const OPTIONS: { mode: ViewMode; label: string; icon: typeof EyeIcon }[] = [
  { mode: "edit", label: "Edit", icon: PencilLineIcon },
  { mode: "preview", label: "Preview", icon: EyeIcon },
];

/** Navbar Edit / Preview switch (applies to every page). */
export function ViewModeToggle({ className }: { className?: string }) {
  const viewMode = useViewMode();
  // Outside a ViewModeProvider (e.g. the 404 page) there is nothing to switch.
  if (!viewMode) return null;
  const { mode, setMode } = viewMode;

  return (
    <div
      role="group"
      aria-label="Page mode"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/60 p-0.5 dark:border-white/10",
        className,
      )}
    >
      {OPTIONS.map(({ mode: option, label, icon: Icon }) => {
        const active = mode === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            aria-label={label}
            title={`${label} mode`}
            onClick={() => setMode(option)}
            className={cn(
              "inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors lg:min-h-7 lg:min-w-0 lg:px-2.5",
              "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              active
                ? option === "edit"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            <span className="hidden lg:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
