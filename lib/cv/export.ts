import { blockKey } from "@/lib/cv/blocks";
import { A4, CV_TYPE, softBreakLongWords } from "@/lib/cv/page";
import type { Cv } from "@/types/cv";

/** Accent for headings and rules in exported files. */
const ACCENT = "#0f9f62";

/** File name base like "ali-sweid-cv". */
export function cvFileBase(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "cv"}-cv`;
}

/** "linkedin.com/in/slug" for display. */
export function linkedinLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

export type CvContactItem = {
  kind: "email" | "phone" | "address" | "linkedin";
  label: string;
  href?: string;
};

/** Contact details in display order (only the ones that are set). */
export function cvContactItems(cv: Cv): CvContactItem[] {
  const items: CvContactItem[] = [];
  if (cv.email)
    items.push({ kind: "email", label: cv.email, href: `mailto:${cv.email}` });
  if (cv.phone)
    items.push({
      kind: "phone",
      label: cv.phone,
      href: `tel:${cv.phone.replace(/[^\d+]/g, "")}`,
    });
  if (cv.address) items.push({ kind: "address", label: cv.address });
  if (cv.linkedinUrl)
    items.push({
      kind: "linkedin",
      label: linkedinLabel(cv.linkedinUrl),
      href: cv.linkedinUrl,
    });
  return items;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * A standalone, print-friendly HTML file. Text fields are escaped; section
 * bodies are rich-text HTML already sanitized on save and on read.
 */
export function buildCvHtml(cv: Cv): string {
  const contacts = cvContactItems(cv)
    .map((c) =>
      c.href
        ? `<a href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a>`
        : `<span>${escapeHtml(c.label)}</span>`,
    )
    .join('<span class="dot" aria-hidden="true">·</span>');

  const sections = cv.sections
    .map(
      (s) => `    <section>
      <h2>${escapeHtml(s.name)}</h2>
      <hr>
      <div class="body">${s.body}</div>
    </section>`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(cv.name)} — CV</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f4f5f7; color: #1a1a1a; font: 15px/1.6 Roboto, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { width: 210mm; max-width: 100%; min-height: 297mm; margin: 32px auto; background: #fff; padding: 44pt 40pt; border-radius: 3px; box-shadow: 0 10px 30px -18px rgba(0,0,0,.35); }
  header { border-bottom: 2px solid ${ACCENT}; padding-bottom: 18px; margin-bottom: 8px; text-align: center; }
  h1 { margin: 0; font-size: 32px; line-height: 1.15; letter-spacing: -0.01em; overflow-wrap: anywhere; }
  .job { margin: 6px 0 0; font-size: 17px; color: #4b5563; overflow-wrap: anywhere; }
  .contact { margin-top: 12px; font-size: 13.5px; color: #374151; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 10px; overflow-wrap: anywhere; }
  .contact a { color: inherit; text-decoration: none; border-bottom: 1px solid #d1d5db; }
  .dot { color: #9ca3af; }
  section { margin-top: 24px; break-inside: avoid-page; }
  h2 { margin: 0; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: ${ACCENT}; overflow-wrap: anywhere; }
  section hr { border: 0; border-top: 1px solid #e5e7eb; margin: 6px 0 10px; }
  .body > * { margin: 0 0 5pt; }
  .body p, .body li, .body tr { break-inside: avoid; }
  h2, section hr { break-after: avoid; }
  .body ul, .body ol { padding-left: 22px; }
  .body li + li { margin-top: 3px; }
  .body table { border-collapse: collapse; width: 100%; font-size: 14px; }
  .body th, .body td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: top; }
  .body th { background: #f9fafb; }
  @media (max-width: 640px) { main { margin: 0; padding: 28px 20px; border-radius: 0; } }
  @media print { body { background: #fff; } main { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; } }
</style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(cv.name)}</h1>
${cv.jobTitle ? `      <p class="job">${escapeHtml(cv.jobTitle)}</p>\n` : ""}${contacts ? `      <div class="contact">${contacts}</div>\n` : ""}    </header>
${sections}
  </main>
</body>
</html>
`;
}

type PdfNode = Record<string, unknown> | string;
type HtmlToPdf = (html: string) => PdfNode | PdfNode[];

/** pdfmake document for the CV; `htmlToPdf` converts section bodies. */
/** Applies soft breaks to every string in converted pdfmake content. */
function softBreakNodes(node: unknown): unknown {
  if (typeof node === "string") return softBreakLongWords(node);
  if (Array.isArray(node)) return node.map(softBreakNodes);
  if (node && typeof node === "object") {
    const copy: Record<string, unknown> = { ...(node as object) };
    for (const key of ["text", "stack", "ul", "ol", "columns"]) {
      if (key in copy) copy[key] = softBreakNodes(copy[key]);
    }
    return copy;
  }
  return node;
}

const CONTENT_WIDTH_PT = A4.widthPt - 2 * A4.marginXPt;

const rule = (width: number, color: string, margin: number[]) => ({
  canvas: [
    {
      type: "line",
      x1: 0,
      y1: 0,
      x2: CONTENT_WIDTH_PT,
      y2: 0,
      lineWidth: width,
      lineColor: color,
    },
  ],
  margin,
});

/**
 * pdfmake document for the CV — same A4 size, margins and type sizes as
 * the on-screen sheets (lib/cv/page.ts). `htmlToPdf` converts section bodies.
 */
export function buildCvPdfDefinition(
  cv: Cv,
  htmlToPdf: HtmlToPdf,
  layout: {
    /** Splits a section body into blocks (see lib/cv/blocks.ts). */
    split?: (html: string) => string[];
    /** Keys of blocks that start a new page, from the on-screen sheets. */
    pageStarts?: string[];
  } = {},
) {
  const split = layout.split ?? ((html: string) => [html]);
  const starts = new Set(layout.pageStarts ?? []);
  /** Adds an explicit page break before the block's first node. */
  const at = (key: string, nodes: PdfNode[]): PdfNode[] => {
    if (!starts.has(key) || nodes.length === 0) return nodes;
    const [first, ...rest] = nodes;
    const node = typeof first === "string" ? { text: first } : first!;
    return [{ ...node, pageBreak: "before" }, ...rest];
  };
  const contacts = cvContactItems(cv);
  const contactLine: PdfNode[] = contacts.flatMap((c, i) => [
    ...(i > 0 ? [{ text: "   ·   ", color: "#9ca3af" }] : []),
    c.href
      ? { text: softBreakLongWords(c.label), link: c.href, color: "#374151" }
      : { text: softBreakLongWords(c.label), color: "#374151" },
  ]);

  const content: PdfNode[] = [
    { text: softBreakLongWords(cv.name), style: "name", alignment: "center" },
    ...(cv.jobTitle
      ? [
          {
            text: softBreakLongWords(cv.jobTitle),
            style: "job",
            alignment: "center",
          },
        ]
      : []),
    ...(contactLine.length
      ? [{ text: contactLine, style: "contact", alignment: "center" }]
      : []),
    rule(1.5, ACCENT, [0, 10, 0, 0]),
  ];

  for (const section of cv.sections) {
    content.push(
      ...at(blockKey.title(section.id), [
        {
          text: softBreakLongWords(section.name.toUpperCase()),
          style: "sectionTitle",
          // Marks the title so it never ends a page alone (pageBreakBefore).
          headlineLevel: 1,
        },
        rule(0.75, "#e5e7eb", [0, 4, 0, 7]),
      ]),
    );
    const parts = section.body ? split(section.body) : [];
    parts.forEach((html, n) => {
      const nodes = [softBreakNodes(htmlToPdf(html)) as PdfNode | PdfNode[]]
        .flat()
        .map((node, k, all) =>
          // 5pt between blocks, like the sheets (on each block's last node).
          k === all.length - 1 && typeof node === "object"
            ? { ...node, margin: [0, 0, 0, n === parts.length - 1 ? 0 : 5] }
            : node,
        );
      content.push(...at(blockKey.part(section.id, n), nodes));
    });
  }

  return {
    pageSize: "A4" as const,
    pageMargins: [A4.marginXPt, A4.marginYPt, A4.marginXPt, A4.marginYPt] as [
      number,
      number,
      number,
      number,
    ],
    info: { title: `${cv.name} — CV`, author: cv.name },
    defaultStyle: {
      font: "Roboto",
      fontSize: CV_TYPE.bodyPt,
      // A touch tighter than the sheets, so each page never overflows the
      // breaks taken from them.
      lineHeight: 1.24,
      color: "#1a1a1a",
    },
    styles: {
      name: { fontSize: CV_TYPE.namePt, bold: true },
      job: { fontSize: CV_TYPE.jobPt, color: "#4b5563", margin: [0, 3, 0, 0] },
      contact: { fontSize: CV_TYPE.contactPt, margin: [0, 8, 0, 0] },
      sectionTitle: {
        fontSize: CV_TYPE.sectionTitlePt,
        bold: true,
        color: ACCENT,
        characterSpacing: 1,
        margin: [0, 14, 0, 0],
      },
    },
    content,
    // Move a section title (and its rule) to the next page if nothing of
    // the section would follow it on this page.
    pageBreakBefore: (
      node: { headlineLevel?: number },
      following: { nodes?: unknown[] }[] | unknown[],
    ) => node.headlineLevel === 1 && following.length <= 1,
    footer: (page: number, pages: number) =>
      pages > 1
        ? {
            text: `${page} / ${pages}`,
            alignment: "center",
            fontSize: 8,
            color: "#9ca3af",
            margin: [0, 16, 0, 0],
          }
        : null,
  };
}
