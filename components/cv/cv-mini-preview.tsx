"use client";

import { useEffect, useRef, useState } from "react";

import {
  SECTION_GAP,
  SHEET_VARS,
  SheetHeader,
  SheetSectionTitle,
} from "@/components/cv/cv-pages";
import { A4, A4_PX } from "@/lib/cv/page";
import type { Cv } from "@/types/cv";

/**
 * Small picture of the top of the CV's first A4 page, scaled to fit its
 * frame. Decorative (the card's text says the same), so hidden from AT.
 */
export function CvMiniPreview({ cv }: { cv: Cv }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      // Sheet fills 84% of the frame width, centred.
      const width = (entry?.contentRect.width ?? 0) * 0.84;
      setScale(width / A4.widthPx);
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[linear-gradient(160deg,color-mix(in_oklab,var(--primary)_14%,var(--muted)),var(--muted))]"
    >
      <div
        className="absolute top-[10%] left-1/2 origin-top rounded-[3px] bg-white text-[#1a1a1a] shadow-[0_2px_6px_rgba(0,0,0,0.08),0_24px_48px_-16px_rgba(0,0,0,0.35)] transition-transform duration-500 ease-out group-hover:-translate-y-1"
        style={{
          ...SHEET_VARS,
          width: A4.widthPx,
          height: A4.heightPx,
          padding: `${A4_PX.marginY}px ${A4_PX.marginX}px`,
          transform: `translateX(-50%) scale(${scale ?? 0.42})`,
          opacity: scale === null ? 0 : 1,
        }}
      >
        <SheetHeader cv={cv} linked={false} />
        {cv.sections.map((s) => (
          <div key={s.id} style={{ marginTop: SECTION_GAP }}>
            <SheetSectionTitle name={s.name} />
            {s.body ? (
              <div
                className="rich-text cv-sheet-body"
                dangerouslySetInnerHTML={{ __html: s.body }}
              />
            ) : null}
          </div>
        ))}
      </div>
      {/* Fade the sheet out where the frame cuts it. */}
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[color-mix(in_oklab,var(--muted)_92%,transparent)] to-transparent" />
    </div>
  );
}
