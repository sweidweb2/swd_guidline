export type TextPart = { text: string; href?: string };

const URL_RE = /https?:\/\/[^\s<>"]+/gi;

/** Splits plain text into plain and http(s) link parts, in order. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_RE)) {
    // Punctuation that ends a sentence isn't part of the link; a closing
    // bracket is only when the link also opens one (Wikipedia-style URLs).
    let url = match[0].replace(/[.,;:!?'،؛؟]+$/, "");
    while (url.endsWith(")") && !url.includes("(")) {
      url = url.slice(0, -1).replace(/[.,;:!?'،؛؟]+$/, "");
    }
    if (!URL.canParse(url)) continue;
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: url, href: url });
    last = match.index + url.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
