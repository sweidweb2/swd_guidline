/** Optional XML declaration, then an <svg> root that closes at the end. */
const SVG_START_RE = /^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]/i;
const SVG_END_RE = /<\/svg>\s*$/i;

/** True when the text looks like a single SVG document. */
export function looksLikeSvg(value: string): boolean {
  return SVG_START_RE.test(value) && SVG_END_RE.test(value);
}

/**
 * `data:` URL for drawing saved SVG markup with an <img>. Browsers never run
 * scripts or load external resources from an SVG shown as an image, so
 * stored markup can't inject code into the page.
 */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
