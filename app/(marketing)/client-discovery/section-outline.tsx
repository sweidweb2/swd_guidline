"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { OPEN_SECTION_EVENT } from "./events";

export type OutlineItem = {
  /** Element id of the section to jump to. */
  id: string;
  label: string;
  /** Phase order number, shown before the label. */
  number?: number;
};

function useActiveSection(ids: string[], offset: number) {
  const [active, setActive] = useState(ids[0]);
  // After an outline click, keep that item active until the user scrolls
  // themselves (the page may not be able to bring a late section to the top).
  const locked = useRef(false);

  useEffect(() => {
    // Sections overlapping the band between the sticky bars and a line a
    // quarter down the screen; the last of them is the one being read. The
    // browser tracks this (IntersectionObserver), so scrolling doesn't
    // measure every section each frame.
    const inBand = new Set<string>();
    let atBottom = false;
    let observer: IntersectionObserver | null = null;

    const pick = () => {
      if (locked.current) return;
      if (atBottom) {
        setActive(ids[ids.length - 1]);
        return;
      }
      const current = ids.findLast((id) => inBand.has(id));
      // Between two sections (a gap in the band): keep the last one.
      if (current) setActive(current);
    };

    const observe = () => {
      observer?.disconnect();
      inBand.clear();
      const line = offset + window.innerHeight * 0.25;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = entry.target.id;
            if (entry.isIntersecting) inBand.add(id);
            else inBand.delete(id);
          }
          pick();
        },
        {
          rootMargin: `-${offset}px 0px -${Math.max(0, window.innerHeight - line)}px 0px`,
        },
      );
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    };

    // The last sections may never reach the line: at the very bottom of the
    // page the last one is active (one cheap check per frame).
    let frame = 0;
    const checkBottom = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4;
        if (bottom !== atBottom) {
          atBottom = bottom;
          pick();
        }
      });
    };

    const unlock = () => {
      locked.current = false;
    };
    observe();
    checkBottom();
    window.addEventListener("scroll", checkBottom, { passive: true });
    window.addEventListener("resize", observe);
    for (const type of ["wheel", "touchstart", "keydown"] as const) {
      window.addEventListener(type, unlock, { passive: true });
    }
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", checkBottom);
      window.removeEventListener("resize", observe);
      for (const type of ["wheel", "touchstart", "keydown"] as const) {
        window.removeEventListener(type, unlock);
      }
    };
  }, [ids, offset]);

  const select = (id: string) => {
    locked.current = true;
    setActive(id);
  };

  return [active, select] as const;
}

function jumpTo(id: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SECTION_EVENT, { detail: id }));
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}

/** "On this page" links. Highlights the section currently in view. */
export function SectionOutline({
  items,
  offset,
  className,
}: {
  items: OutlineItem[];
  /** Height of sticky bars above the content, in px. */
  offset: number;
  className?: string;
}) {
  const [ids] = useState(() => items.map((item) => item.id));
  const [active, select] = useActiveSection(ids, offset);

  return (
    <ol className={cn("border-l border-border", className)}>
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              title={item.label}
              aria-current={isActive ? "location" : undefined}
              onClick={(event) => {
                event.preventDefault();
                select(item.id);
                jumpTo(item.id);
              }}
              className={cn(
                "-ml-px flex min-h-11 items-start gap-2 border-l-2 py-2 pr-2 pl-4 text-sm leading-snug transition-colors lg:min-h-0 lg:py-1.5",
                "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                isActive
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {item.number !== undefined ? (
                <span
                  className={cn(
                    "shrink-0 tabular-nums",
                    isActive
                      ? "text-[#2f7d92] dark:text-[#84c6d8]"
                      : "text-muted-foreground/70",
                  )}
                >
                  {String(item.number).padStart(2, "0")}
                </span>
              ) : null}
              <span className="min-w-0 lg:truncate">{item.label}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
