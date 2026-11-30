"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type OutlineItem = {
  /** Element id of the section to jump to. */
  id: string;
  label: string;
  /** Phase order number, shown before the label. */
  number?: number;
};

/** Fired so the phases accordion can open the section being jumped to. */
export const OPEN_SECTION_EVENT = "client-discovery:open-section";

function useActiveSection(ids: string[], offset: number) {
  const [active, setActive] = useState(ids[0]);
  // After an outline click, keep that item active until the user scrolls
  // themselves (the page may not be able to bring a late section to the top).
  const locked = useRef(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (locked.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = offset + window.innerHeight * 0.25;
        let current = ids[0];
        for (const id of ids) {
          const el = document.getElementById(id);
          if (!el || el.offsetParent === null) continue; // hidden panel
          if (el.getBoundingClientRect().top <= line) current = id;
        }
        const atBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 4;
        setActive(atBottom ? ids[ids.length - 1] : current);
      });
    };
    const unlock = () => {
      locked.current = false;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    for (const type of ["wheel", "touchstart", "keydown"] as const) {
      window.addEventListener(type, unlock, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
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
                  ? "border-[#4FA8C0] font-medium text-foreground"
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
