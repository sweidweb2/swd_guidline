"use client";

import { PlusIcon } from "lucide-react";

/** Dashed placeholder card (first in the grid) that opens the create form. */
export function CreateCvCard({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex h-full min-h-80 w-full flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border bg-card/40 p-6 text-center transition-[border-color,background-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    >
      <svg
        viewBox="0 0 140 110"
        aria-hidden
        className="h-24 w-auto transition-transform duration-300 ease-out group-hover:scale-105"
      >
        <rect
          x="40"
          y="6"
          width="72"
          height="92"
          rx="7"
          className="fill-muted stroke-border"
          strokeWidth="1.5"
        />
        <rect
          x="28"
          y="14"
          width="72"
          height="92"
          rx="7"
          className="fill-background stroke-foreground/25"
          strokeWidth="1.5"
        />
        <circle cx="46" cy="34" r="9" className="fill-primary/25" />
        <circle cx="46" cy="31.5" r="3.5" className="fill-primary/70" />
        <path d="M39.5 41a7 7 0 0 1 13 0" className="fill-primary/70" />
        <rect
          x="60"
          y="27"
          width="30"
          height="4.5"
          rx="2.25"
          className="fill-foreground/30"
        />
        <rect
          x="60"
          y="36"
          width="22"
          height="3.5"
          rx="1.75"
          className="fill-foreground/15"
        />
        <rect
          x="37"
          y="54"
          width="18"
          height="3"
          rx="1.5"
          className="fill-primary/60"
        />
        <rect
          x="37"
          y="62"
          width="54"
          height="3"
          rx="1.5"
          className="fill-foreground/15"
        />
        <rect
          x="37"
          y="69"
          width="46"
          height="3"
          rx="1.5"
          className="fill-foreground/15"
        />
        <rect
          x="37"
          y="80"
          width="18"
          height="3"
          rx="1.5"
          className="fill-primary/60"
        />
        <rect
          x="37"
          y="88"
          width="50"
          height="3"
          rx="1.5"
          className="fill-foreground/15"
        />
        <circle cx="104" cy="90" r="14" className="fill-primary" />
        <path
          d="M104 83v14M97 90h14"
          className="stroke-primary-foreground"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="grid gap-1">
        <span className="inline-flex items-center justify-center gap-1.5 font-heading text-base font-semibold text-foreground">
          <PlusIcon className="size-4 text-primary" />
          Create CV
        </span>
        <span className="text-sm text-muted-foreground">
          {disabled
            ? "You've reached the CV limit"
            : "Start a new CV with your details"}
        </span>
      </span>
    </button>
  );
}
