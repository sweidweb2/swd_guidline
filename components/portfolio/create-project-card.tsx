"use client";

import { PlusIcon } from "lucide-react";

/** Dashed placeholder card (first in the grid) that opens the create form. */
export function CreateProjectCard({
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
      className="group flex h-full min-h-72 w-full flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border bg-card/40 p-6 text-center transition-[border-color,background-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    >
      <CreateIllustration />
      <span className="grid gap-1">
        <span className="inline-flex items-center justify-center gap-1.5 font-heading text-base font-semibold text-foreground">
          <PlusIcon className="size-4 text-primary" />
          Create project
        </span>
        <span className="text-sm text-muted-foreground">
          {disabled
            ? "The portfolio is full"
            : "Add a project with an image and links"}
        </span>
      </span>
    </button>
  );
}

function CreateIllustration() {
  return (
    <svg
      viewBox="0 0 160 110"
      aria-hidden
      className="h-24 w-auto transition-transform duration-300 ease-out group-hover:scale-105"
    >
      {/* back card */}
      <rect
        x="38"
        y="8"
        width="96"
        height="66"
        rx="8"
        className="fill-muted stroke-border"
        strokeWidth="1.5"
      />
      {/* front browser window */}
      <rect
        x="22"
        y="22"
        width="104"
        height="72"
        rx="8"
        className="fill-background stroke-foreground/25"
        strokeWidth="1.5"
      />
      <path d="M22 36h104" className="stroke-foreground/15" strokeWidth="1.5" />
      <circle cx="31" cy="29" r="2" className="fill-foreground/25" />
      <circle cx="38" cy="29" r="2" className="fill-foreground/25" />
      <circle cx="45" cy="29" r="2" className="fill-foreground/25" />
      {/* image placeholder: hills + sun */}
      <rect
        x="31"
        y="43"
        width="50"
        height="34"
        rx="4"
        className="fill-primary/15"
      />
      <circle cx="70" cy="52" r="4" className="fill-primary/60" />
      <path
        d="M31 73l14-13 10 9 7-6 19 14v0H35a4 4 0 0 1-4-4z"
        className="fill-primary/50"
      />
      <rect
        x="88"
        y="45"
        width="28"
        height="4"
        rx="2"
        className="fill-foreground/20"
      />
      <rect
        x="88"
        y="54"
        width="22"
        height="4"
        rx="2"
        className="fill-foreground/12"
      />
      <rect
        x="88"
        y="63"
        width="25"
        height="4"
        rx="2"
        className="fill-foreground/12"
      />
      {/* plus badge */}
      <circle cx="126" cy="88" r="14" className="fill-primary" />
      <path
        d="M126 81v14M119 88h14"
        className="stroke-primary-foreground"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
