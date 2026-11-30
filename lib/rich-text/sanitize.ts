import sanitizeHtml from "sanitize-html";

import { RICH_TEXT_SIZE_VALUES } from "@/lib/rich-text/font-sizes";

/**
 * Server-side only (sanitize-html is large — never import from a Client
 * Component). Keeps only what the basic editor can produce.
 */
const SIZE_PATTERN = new RegExp(
  `^(?:${RICH_TEXT_SIZE_VALUES.map((v) => v.replace(".", "\\.")).join("|")})$`,
);

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "em", "u", "s", "ul", "ol", "li", "span"],
  allowedAttributes: { span: ["style"] },
  allowedStyles: { span: { "font-size": [SIZE_PATTERN] } },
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
