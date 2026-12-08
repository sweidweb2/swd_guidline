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
  main { max-width: 800px; margin: 32px auto; background: #fff; padding: 48px 56px; border-radius: 12px; box-shadow: 0 10px 30px -18px rgba(0,0,0,.35); }
  header { border-bottom: 2px solid ${ACCENT}; padding-bottom: 18px; margin-bottom: 8px; text-align: center; }
  h1 { margin: 0; font-size: 32px; line-height: 1.15; letter-spacing: -0.01em; overflow-wrap: anywhere; }
  .job { margin: 6px 0 0; font-size: 17px; color: #4b5563; overflow-wrap: anywhere; }
  .contact { margin-top: 12px; font-size: 13.5px; color: #374151; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 10px; overflow-wrap: anywhere; }
  .contact a { color: inherit; text-decoration: none; border-bottom: 1px solid #d1d5db; }
  .dot { color: #9ca3af; }
  section { margin-top: 24px; break-inside: avoid-page; }
  h2 { margin: 0; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: ${ACCENT}; overflow-wrap: anywhere; }
  section hr { border: 0; border-top: 1px solid #e5e7eb; margin: 6px 0 10px; }
  .body > * { margin: 0 0 8px; }
  .body ul, .body ol { padding-left: 22px; }
  .body li + li { margin-top: 3px; }
  .body table { border-collapse: collapse; width: 100%; font-size: 14px; }
  .body th, .body td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; vertical-align: top; }
  .body th { background: #f9fafb; }
  @media (max-width: 640px) { main { margin: 0; padding: 28px 20px; border-radius: 0; } }
  @media print { body { background: #fff; } main { margin: 0; padding: 0; box-shadow: none; max-width: none; } }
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
export function buildCvPdfDefinition(cv: Cv, htmlToPdf: HtmlToPdf) {
  const contacts = cvContactItems(cv);
  const contactLine: PdfNode[] = contacts.flatMap((c, i) => [
    ...(i > 0 ? [{ text: "   ·   ", color: "#9ca3af" }] : []),
    c.href
      ? { text: c.label, link: c.href, color: "#374151" }
      : { text: c.label, color: "#374151" },
  ]);

  const content: PdfNode[] = [
    { text: cv.name, style: "name", alignment: "center" },
    ...(cv.jobTitle
      ? [{ text: cv.jobTitle, style: "job", alignment: "center" }]
      : []),
    ...(contactLine.length
      ? [{ text: contactLine, style: "contact", alignment: "center" }]
      : []),
    {
      canvas: [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: 515,
          y2: 0,
          lineWidth: 1.5,
          lineColor: ACCENT,
        },
      ],
      margin: [0, 10, 0, 4],
    },
  ];

  for (const section of cv.sections) {
    content.push({
      stack: [
        { text: section.name.toUpperCase(), style: "sectionTitle" },
        {
          canvas: [
            {
              type: "line",
              x1: 0,
              y1: 0,
              x2: 515,
              y2: 0,
              lineWidth: 0.75,
              lineColor: "#e5e7eb",
            },
          ],
          margin: [0, 0, 0, 7],
        },
        ...(section.body ? [htmlToPdf(section.body)].flat() : []),
      ],
      unbreakable: false,
      margin: [0, 14, 0, 0],
    });
  }

  return {
    pageSize: "A4" as const,
    pageMargins: [40, 44, 40, 44] as [number, number, number, number],
    info: { title: `${cv.name} — CV`, author: cv.name },
    defaultStyle: {
      font: "Roboto",
      fontSize: 10.5,
      lineHeight: 1.3,
      color: "#1a1a1a",
    },
    styles: {
      name: { fontSize: 24, bold: true },
      job: { fontSize: 13, color: "#4b5563", margin: [0, 3, 0, 0] },
      contact: { fontSize: 9.5, margin: [0, 8, 0, 0] },
      sectionTitle: {
        fontSize: 10,
        bold: true,
        color: ACCENT,
        characterSpacing: 1,
        margin: [0, 0, 0, 5],
      },
    },
    content,
  };
}
