import sanitizeHtml from "sanitize-html";

import { toHighlightHex, toPaletteHex } from "@/lib/rich-text/colors";
import { RICH_TEXT_SIZE_VALUES } from "@/lib/rich-text/font-sizes";

/**
 * Server-side only (sanitize-html is large — never import from a Client
 * Component). Keeps only what the basic editor can produce.
 */
const SIZES = new Set<string>(RICH_TEXT_SIZE_VALUES);

/** Keep allowed span styles; colors normalized to palette hex (highlights to the highlighter set). */
function cleanSpanStyle(style: string | undefined): string {
  if (!style) return "";
  const kept: string[] = [];
  for (const declaration of style.split(";")) {
    const index = declaration.indexOf(":");
    if (index === -1) continue;
    const property = declaration.slice(0, index).trim().toLowerCase();
    const value = declaration
      .slice(index + 1)
      .trim()
      .toLowerCase();
    if (property === "font-size" && SIZES.has(value)) {
      kept.push(`font-size:${value}`);
    } else if (property === "color") {
      const hex = toPaletteHex(value);
      if (hex) kept.push(`color:${hex}`);
    } else if (property === "background-color") {
      const hex = toHighlightHex(value);
      if (hex) kept.push(`background-color:${hex}`);
    }
  }
  return kept.join(";");
}

const TABLE_TAGS = [
  "table",
  "colgroup",
  "col",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

/** Keep colspan / rowspan only when they are small whole numbers. */
function cleanSpan(value: string | undefined): string | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 1 && n <= 4 ? String(n) : undefined;
}

function cleanCell(tagName: string, attribs: sanitizeHtml.Attributes) {
  const cleaned: sanitizeHtml.Attributes = {};
  const colspan = cleanSpan(attribs.colspan);
  const rowspan = cleanSpan(attribs.rowspan);
  if (colspan) cleaned.colspan = colspan;
  if (rowspan) cleaned.rowspan = rowspan;
  return { tagName, attribs: cleaned };
}

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "em",
    "u",
    "s",
    "ul",
    "ol",
    "li",
    "span",
    ...TABLE_TAGS,
  ],
  allowedAttributes: {
    span: ["style"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
  },
  // Styles are already filtered by cleanSpanStyle; don't re-parse them.
  parseStyleAttributes: false,
  transformTags: {
    th: cleanCell,
    td: cleanCell,
    span: (tagName, attribs) => {
      const style = cleanSpanStyle(attribs.style);
      const cleaned: sanitizeHtml.Attributes = {};
      if (style) cleaned.style = style;
      return { tagName, attribs: cleaned };
    },
  },
  disallowedTagsMode: "discard",
  // Drop the contents of dangerous tags, not just the tags.
  nonTextTags: ["script", "style", "textarea", "option", "noscript", "iframe"],
};

const SAFE_HREF = /^(https?:\/\/|mailto:)/i;

/** Same as OPTIONS plus links (http, https, mailto) that open in a new tab. */
const LINK_OPTIONS: sanitizeHtml.IOptions = {
  ...OPTIONS,
  allowedTags: [...(OPTIONS.allowedTags as string[]), "a"],
  allowedAttributes: {
    ...OPTIONS.allowedAttributes,
    a: ["href", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  transformTags: {
    ...OPTIONS.transformTags,
    // An unsafe or missing href turns the link into plain text.
    a: (tagName, attribs): sanitizeHtml.Tag => {
      const href = (attribs.href ?? "").trim();
      if (!SAFE_HREF.test(href)) return { tagName: "span", attribs: {} };
      return {
        tagName,
        attribs: {
          href,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      };
    },
  },
};

export function sanitizeRichText(
  html: string,
  /** links: keep http(s) / mailto links (only editors with allowLinks). */
  { links = false }: { links?: boolean } = {},
): string {
  return sanitizeHtml(html, links ? LINK_OPTIONS : OPTIONS).trim();
}

/** True when the HTML has no visible text (e.g. `<p></p>`). */
export function isRichTextEmpty(html: string): boolean {
  return (
    sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
      .replace(/&nbsp;/g, " ")
      .trim().length === 0
  );
}
