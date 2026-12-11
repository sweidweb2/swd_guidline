"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { LinkedInIcon } from "@/components/brand/linkedin-icon";
import { blockKey, splitBody } from "@/lib/cv/blocks";
import { cvContactItems, type CvContactItem } from "@/lib/cv/export";
import {
  A4,
  A4_PX,
  CV_TYPE,
  paginate,
  ptToPx,
  type PageBlock,
} from "@/lib/cv/page";
import { cn } from "@/lib/utils";
import type { Cv } from "@/types/cv";

/** Same accent as the PDF / HTML export. */
const ACCENT = "#843054";

const ICONS: Record<
  CvContactItem["kind"],
  React.ComponentType<{ className?: string }>
> = {
  email: MailIcon,
  phone: PhoneIcon,
  address: MapPinIcon,
  linkedin: LinkedInIcon,
};

type Block = PageBlock & { key: string; node: ReactNode };

// Spacing in px, mirroring the PDF (pt × 4/3).
export const SECTION_GAP = ptToPx(14);
const PARAGRAPH_GAP = ptToPx(5);

/** Paper styles: fixed light colours (it's a sheet of paper) at A4 sizes. */
export const SHEET_VARS = {
  "--foreground": "#1a1a1a",
  "--muted-foreground": "#4b5563",
  "--border": "#e5e7eb",
  fontSize: `${ptToPx(CV_TYPE.bodyPt)}px`,
  lineHeight: 1.5,
} as CSSProperties;

const subscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/** Name, job title and contacts. `linked: false` renders contacts as text. */
export function SheetHeader({
  cv,
  linked = true,
}: {
  cv: Cv;
  linked?: boolean;
}) {
  const contacts = cvContactItems(cv);
  return (
    <header className="text-center">
      <h1
        className="font-semibold tracking-tight break-words text-[#1a1a1a]"
        style={{ fontSize: ptToPx(CV_TYPE.namePt), lineHeight: 1.2 }}
      >
        {cv.name}
      </h1>
      {cv.jobTitle ? (
        <p
          className="break-words text-[#4b5563]"
          style={{ fontSize: ptToPx(CV_TYPE.jobPt), marginTop: ptToPx(3) }}
        >
          {cv.jobTitle}
        </p>
      ) : null}
      {contacts.length > 0 ? (
        <ul
          className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[#374151]"
          style={{
            fontSize: ptToPx(CV_TYPE.contactPt),
            marginTop: ptToPx(8),
          }}
        >
          {contacts.map((c) => {
            const Icon = ICONS[c.kind];
            const inner = (
              <>
                <Icon className="size-3.5 shrink-0 text-[#6b7280]" />
                <span className="break-all">{c.label}</span>
              </>
            );
            return (
              <li key={c.kind} className="max-w-full">
                {c.href && linked ? (
                  <a
                    href={c.href}
                    {...(c.kind === "linkedin"
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-[#843054]/50 focus-visible:outline-none"
                  >
                    {inner}
                  </a>
                ) : (
                  <span className="inline-flex max-w-full items-center gap-1.5">
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      <hr
        className="border-0"
        style={{
          height: 2,
          background: ACCENT,
          marginTop: ptToPx(10),
        }}
      />
    </header>
  );
}

export function SheetSectionTitle({ name }: { name: string }) {
  return (
    <div>
      <h2
        className="font-semibold tracking-[0.1em] break-words uppercase"
        style={{ color: ACCENT, fontSize: ptToPx(CV_TYPE.sectionTitlePt) }}
      >
        {name}
      </h2>
      <hr
        className="border-0 bg-[#e5e7eb]"
        style={{ height: 1, marginTop: ptToPx(4), marginBottom: ptToPx(7) }}
      />
    </div>
  );
}

function buildBlocks(cv: Cv): Block[] {
  const blocks: Block[] = [
    { key: blockKey.header, gap: 0, node: <SheetHeader cv={cv} /> },
  ];
  for (const section of cv.sections) {
    const parts = section.body ? splitBody(section.body) : [];
    blocks.push({
      key: blockKey.title(section.id),
      gap: SECTION_GAP,
      keepWithNext: parts.length > 0,
      node: <SheetSectionTitle name={section.name} />,
    });
    parts.forEach((html, i) =>
      blocks.push({
        key: blockKey.part(section.id, i),
        gap: i === 0 ? 0 : PARAGRAPH_GAP,
        node: (
          <div
            className="rich-text cv-sheet-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ),
      }),
    );
  }
  return blocks;
}

/**
 * Measures every block at A4 content width and splits them into pages.
 * `pages` is null until measured (first paint / server render).
 */
export function useCvPages(cv: Cv) {
  const isClient = useIsClient();
  const blocks = useMemo(
    () => (isClient ? buildBlocks(cv) : null),
    [cv, isClient],
  );
  const measureRef = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<number[] | null>(null);

  useEffect(() => {
    const root = measureRef.current;
    if (!root || !blocks) return;
    const read = () =>
      setHeights(
        Array.from(root.children).map(
          (el) => (el as HTMLElement).getBoundingClientRect().height,
        ),
      );
    // Fires once on observe, again when fonts load or content reflows.
    const observer = new ResizeObserver(read);
    observer.observe(root);
    for (const child of Array.from(root.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [blocks]);

  const pages = useMemo(
    () =>
      blocks && heights && heights.length === blocks.length
        ? paginate(blocks, heights, A4_PX.contentHeight)
        : null,
    [blocks, heights],
  );

  const measurer = blocks ? (
    <div
      aria-hidden
      inert
      className="pointer-events-none invisible fixed top-0 -left-[9999px]"
      style={{ ...SHEET_VARS, width: A4_PX.contentWidth }}
    >
      <div ref={measureRef} className="flow-root">
        {blocks.map((block) => (
          <div key={block.key} className="flow-root">
            {block.node}
          </div>
        ))}
      </div>
    </div>
  ) : null;

  /** Keys of the blocks that start pages 2, 3, … (for the PDF export). */
  const pageStarts = useMemo(
    () =>
      blocks && pages
        ? pages.slice(1).map((page) => blocks[page[0]!]!.key)
        : null,
    [blocks, pages],
  );

  return { blocks, pages, heights, pageStarts, measurer };
}

/** Scales a fixed-width A4 sheet down to fit narrow screens. */
function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? A4.widthPx;
      setScale(Math.min(1, width / A4.widthPx));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, scale };
}

function Sheet({
  scale,
  label,
  children,
}: {
  scale: number;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="relative mx-auto"
      style={{ width: A4.widthPx * scale, height: A4.heightPx * scale }}
    >
      <section
        aria-label={label}
        className="absolute top-0 left-0 origin-top-left overflow-hidden rounded-[3px] bg-white text-[#1a1a1a] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_12px_32px_-12px_rgba(0,0,0,0.25)] ring-1 ring-black/5"
        style={{
          ...SHEET_VARS,
          width: A4.widthPx,
          height: A4.heightPx,
          padding: `${A4_PX.marginY}px ${A4_PX.marginX}px`,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </section>
    </div>
  );
}

/**
 * The CV as A4 pages: content that doesn't fit moves to the next sheet,
 * exactly as the PDF export paginates it.
 */
export function CvPages({ cv, actions }: { cv: Cv; actions?: ReactNode }) {
  const { blocks, pages, heights, measurer } = useCvPages(cv);
  const { ref, scale } = useFitScale();
  const total = pages?.length ?? 1;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          A4 · {total} {total === 1 ? "page" : "pages"}
        </p>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </div>

      <div ref={ref} className="grid gap-6">
        {blocks && pages ? (
          pages.map((indexes, p) => {
            const cut = indexes.some(
              (i) => (heights?.[i] ?? 0) > A4_PX.contentHeight,
            );
            return (
              <div key={p} className="grid gap-2">
                <Sheet scale={scale} label={`Page ${p + 1} of ${total}`}>
                  {indexes.map((i, n) => {
                    const block = blocks[i]!;
                    return (
                      <div
                        key={block.key}
                        className="flow-root"
                        style={{ marginTop: n === 0 ? 0 : block.gap }}
                      >
                        {block.node}
                      </div>
                    );
                  })}
                  <span
                    aria-hidden
                    className="absolute right-0 left-0 text-center text-[11px] text-[#9ca3af]"
                    style={{ bottom: A4_PX.marginY / 2 - 6 }}
                  >
                    {total > 1 ? `${p + 1} / ${total}` : ""}
                  </span>
                </Sheet>
                {cut ? (
                  <p
                    role="note"
                    className="text-center text-xs text-amber-700 dark:text-amber-300"
                  >
                    A paragraph on this page is longer than a whole A4 page and
                    is cut off — split it into shorter paragraphs.
                  </p>
                ) : null}
                {p < total - 1 ? (
                  <p
                    aria-hidden
                    className="flex items-center gap-3 text-xs text-muted-foreground"
                  >
                    <span className="h-px flex-1 border-t border-dashed border-border" />
                    Continues on page {p + 2}
                    <span className="h-px flex-1 border-t border-dashed border-border" />
                  </p>
                ) : null}
              </div>
            );
          })
        ) : (
          // Before measuring (and without JS): one sheet, content flowing.
          <div
            className="mx-auto w-full max-w-[794px] rounded-[3px] bg-white text-[#1a1a1a] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] ring-1 ring-black/5"
            style={{
              ...SHEET_VARS,
              padding: `${A4_PX.marginY}px ${A4_PX.marginX}px`,
            }}
          >
            <SheetHeader cv={cv} />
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
        )}
      </div>
      {measurer}
    </div>
  );
}

/** "A4 · n pages" for the edit bar (measures off-screen). */
export function CvPageCount({ cv, className }: { cv: Cv; className?: string }) {
  const { pages, measurer } = useCvPages(cv);
  const total = pages?.length;
  return (
    <>
      <span
        className={cn("text-xs text-muted-foreground tabular-nums", className)}
        title="How many A4 pages the PDF export will have"
      >
        {total ? `A4 · ${total} ${total === 1 ? "page" : "pages"}` : "A4"}
      </span>
      {measurer}
    </>
  );
}
