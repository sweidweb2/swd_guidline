import sanitizeHtml from "sanitize-html";

import { toPaletteHex } from "@/lib/rich-text/colors";
import { RICH_TEXT_SIZE_VALUES } from "@/lib/rich-text/font-sizes";

/**
 * Server-side only (sanitize-html is large — never import from a Client
 * Component). Keeps only what the basic editor can produce.
 */
const SIZES = new Set<string>(RICH_TEXT_SIZE_VALUES);

/** Keep allowed span styles; colors normalized to palette hex. */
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
    }
  }
  return kept.join(";");
}

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "em", "u", "s", "ul", "ol", "li", "span"],
  allowedAttributes: { span: ["style"] },
  // Styles are already filtered by cleanSpanStyle; don't re-parse them.
  parseStyleAttributes: false,
  transformTags: {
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

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim();
}

/** True when the HTML has no visible text (e.g. `<p></p>`). */
export function isRichTextEmpty(html: string): boolean {
  return (
    sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
      .replace(/&nbsp;/g, " ")
      .trim().length === 0
  );
}
