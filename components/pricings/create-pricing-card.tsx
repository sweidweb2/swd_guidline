"use client";

import { PlusIcon } from "lucide-react";

/** Dashed placeholder card (first in the grid) that opens the create form. */
export function CreatePricingCard({
  onClick,
  disabled,
  hint = "Add a project and its total",
}: {
  onClick: () => void;
  disabled?: boolean;
  /** Line under the title. */
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex h-full min-h-72 w-full flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border bg-card/40 p-6 text-center transition-[border-color,background-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    >
      <svg
        viewBox="0 0 140 110"
        aria-hidden
        className="h-24 w-auto transition-transform duration-300 ease-out group-hover:scale-105"
      >
        <rect
          x="40"
          y="6"
          width="68"
          height="90"
          rx="7"
          className="fill-muted stroke-border"
          strokeWidth="1.5"
        />
        <path
          d="M28 18a6 6 0 0 1 6-6h60a6 6 0 0 1 6 6v86l-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5z"
          className="fill-background stroke-foreground/25"
          strokeWidth="1.5"
        />
        <rect
          x="38"
          y="24"
          width="28"
          height="5"
          rx="2.5"
          className="fill-primary/60"
        />
        <rect
          x="38"
          y="36"
          width="50"
          height="3.5"
          rx="1.75"
          className="fill-foreground/15"
        />
        <rect
          x="38"
          y="44"
          width="42"
          height="3.5"
          rx="1.75"
          className="fill-foreground/15"
        />
        <rect
          x="38"
          y="52"
          width="46"
          height="3.5"
          rx="1.75"
          className="fill-foreground/15"
        />
        <path
          d="M38 64h52"
          className="stroke-foreground/20"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <rect
          x="38"
          y="72"
          width="18"
          height="4"
          rx="2"
          className="fill-foreground/25"
        />
        <rect
          x="66"
          y="70"
          width="24"
          height="7"
          rx="3.5"
          className="fill-primary/70"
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
          Create pricing
        </span>
        <span className="text-sm text-muted-foreground">
          {disabled ? "You've reached the pricing limit" : hint}
        </span>
      </span>
    </button>
  );
}
