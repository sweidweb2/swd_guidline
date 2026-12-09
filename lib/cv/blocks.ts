/**
 * Splits rich-text HTML into page-breakable blocks: one per top-level
 * element, and one per list item for lists. Browser only (uses the DOM).
 * Used by the on-screen A4 sheets and the PDF export so both break pages
 * at the same blocks.
 */
export function splitBody(html: string): string[] {
  const template = document.createElement("template");
  template.innerHTML = html;
  const out: string[] = [];
  for (const node of Array.from(template.content.childNodes)) {
    if (node instanceof HTMLElement) {
      const tag = node.tagName.toLowerCase();
      if (tag === "ul" || tag === "ol") {
        let n = Number(node.getAttribute("start") ?? 1) || 1;
        for (const li of Array.from(node.children)) {
          const start = tag === "ol" ? ` start="${n}"` : "";
          out.push(`<${tag}${start}>${li.outerHTML}</${tag}>`);
          n++;
        }
      } else {
        out.push(node.outerHTML);
      }
    } else if (node.textContent?.trim()) {
      const p = document.createElement("p");
      p.textContent = node.textContent;
      out.push(p.outerHTML);
    }
  }
  return out;
}

/** Block keys, in order: "header", "<sectionId>-title", "<sectionId>-<n>". */
export const blockKey = {
  header: "header",
  title: (sectionId: string) => `${sectionId}-title`,
  part: (sectionId: string, n: number) => `${sectionId}-${n}`,
};
