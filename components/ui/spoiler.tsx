"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type SpoilerState = { hidden: boolean; toggle: () => void; reveal: () => void };

const SpoilerContext = createContext<SpoilerState | null>(null);

function useSpoiler() {
  const ctx = useContext(SpoilerContext);
  if (!ctx) throw new Error("Spoiler parts must be inside <SpoilerGroup>");
  return ctx;
}

/**
 * Shares one hidden/shown state between several <SpoilerText>s and a
 * <SpoilerToggle>. Always starts hidden and is never remembered, so every
 * visit opens with the content covered.
 */
export function SpoilerGroup({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(true);
  return (
    <SpoilerContext.Provider
      value={{
        hidden,
        toggle: () => setHidden((h) => !h),
        reveal: () => setHidden(false),
      }}
    >
      {children}
    </SpoilerContext.Provider>
  );
}

/**
 * Text that shows blurred dust until revealed (like Telegram spoilers).
 * While hidden only `mask` is rendered, never the real text, so it can't be
 * selected, copied or read by a screen reader. Use a fixed mask (not the real
 * value) so its length doesn't give the amount away.
 */
export function SpoilerText({
  children,
  mask,
  label = "Hidden",
  interactive = true,
  className,
}: {
  children: ReactNode;
  mask: string;
  /** Announced instead of the hidden text. */
  label?: string;
  /**
   * Clicking the text (hidden or shown) toggles the whole group, like the
   * eye. Turn off for decorative copies (inside aria-hidden art).
   */
  interactive?: boolean;
  className?: string;
}) {
  const { hidden, toggle } = useSpoiler();

  const content = hidden ? (
    <>
      <span aria-hidden className="block opacity-60 blur-[0.35em]">
        {mask}
      </span>
      <span
        aria-hidden
        className="spoiler-dust absolute inset-0 bg-foreground/[0.06] opacity-70"
      />
    </>
  ) : (
    children
  );
  const look = hidden
    ? "relative inline-block overflow-hidden rounded-[0.3em] align-bottom select-none"
    : undefined;

  if (!interactive) {
    return hidden ? (
      <span role="img" aria-label={label} className={cn(look, className)}>
        {content}
      </span>
    ) : (
      <span className={className}>{children}</span>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        // Cards are links: toggling must not open the details page.
        event.preventDefault();
        event.stopPropagation();
        toggle();
      }}
      aria-pressed={!hidden}
      // Hidden: the name is the label ("Total hidden"); shown: the price.
      aria-label={hidden ? label : undefined}
      title={hidden ? "Click to show" : "Click to hide"}
      className={cn(
        "relative z-10 cursor-pointer rounded-[0.3em] text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        hidden
          ? "inline-block overflow-hidden align-bottom select-none"
          : "inline transition-opacity hover:opacity-75",
        className,
      )}
    >
      {content}
    </button>
  );
}

/** Eye button that shows / hides every SpoilerText of its group. */
export function SpoilerToggle({
  what = "price",
  className,
}: {
  /** "price", "prices", "total"… used in the button's label. */
  what?: string;
  className?: string;
}) {
  const { hidden, toggle } = useSpoiler();
  const Icon = hidden ? EyeIcon : EyeOffIcon;
  return (
    <button
      type="button"
      onClick={(event) => {
        // Cards are links: the eye must not open the details page.
        event.preventDefault();
        event.stopPropagation();
        toggle();
      }}
      aria-pressed={!hidden}
      aria-label={hidden ? `Show ${what}` : `Hide ${what}`}
      title={hidden ? `Show ${what}` : `Hide ${what}`}
      className={cn(
        "relative z-10 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
