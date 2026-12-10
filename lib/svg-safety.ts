/**
 * Strict SVG checker shared by the illustration form (browser) and the
 * server actions, so both reject exactly the same input. It walks the markup
 * tag by tag (no DOM needed) and returns the first problem as a message the
 * user can act on, or null when the SVG is well-formed and safe.
 *
 * Safe means: no scripts or event handlers, no HTML embedded in the SVG, no
 * external or javascript:/data: links, no DOCTYPE/entities (XML bombs), and
 * CSS without imports or external url() loads.
 */

/** Elements that can run code, embed HTML/media or load other documents. */
const FORBIDDEN_ELEMENTS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "audio",
  "video",
  "source",
  "track",
  "canvas",
  "link",
  "meta",
  "base",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "handler",
  "listener",
  "html",
  "body",
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const TAG_RE =
  /<(\/?)([A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
const ATTR_RE = /([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const ENTITY_RE = /&(#\d+|#x[0-9a-f]+|[A-Za-z]+);/gi;
const BAD_AMP_RE = /&(?!#\d+;|#x[0-9a-f]+;|[A-Za-z]+;)/i;
const DANGEROUS_SCHEME_RE = /(?:java|vb)script\s*:|data\s*:/i;
const INTERNAL_REF_RE = /^#[A-Za-z_][\w.:-]*$/;
const XML_DECL_RE = /^\s*<\?xml\s[^>]*\?>/i;

function localName(name: string) {
  const i = name.indexOf(":");
  return (i === -1 ? name : name.slice(i + 1)).toLowerCase();
}

/** Decodes entities; returns null when one isn't a known XML entity. */
function decodeEntities(value: string): string | null {
  let unknown = false;
  const decoded = value.replace(ENTITY_RE, (_, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1]?.toLowerCase() === "x"
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    if (named === undefined) unknown = true;
    return named ?? "";
  });
  return unknown ? null : decoded;
}

/** CSS (style attributes and <style> blocks) must not import or load. */
function cssProblem(css: string): string | null {
  // Decode CSS escapes (\6a avascript → javascript) and drop comments
  // (java/**/script) so neither can hide a keyword.
  const plain = css
    .replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/\\(.)/g, "$1")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  if (/@import|expression\s*\(|-moz-binding|behavior\s*:/i.test(plain)) {
    return "CSS imports, expressions and bindings are not allowed";
  }
  if (DANGEROUS_SCHEME_RE.test(plain)) {
    return "javascript: and data: links are not allowed";
  }
  for (const match of plain.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)) {
    if (!INTERNAL_REF_RE.test(match[2] ?? "")) {
      return "Only internal url(#id) references are allowed";
    }
  }
  return null;
}

function attributeProblem(rawName: string, rawValue: string): string | null {
  const name = rawName.toLowerCase();
  const value = decodeEntities(rawValue);
  if (value === null)
    return "Only the standard XML entities (&amp; &lt; …) are allowed";

  if (localName(name).startsWith("on")) {
    return `Event handler attributes like "${rawName}" are not allowed`;
  }
  if (localName(name) === "href" || localName(name) === "src") {
    return INTERNAL_REF_RE.test(value.trim())
      ? null
      : "Links must point inside the SVG (#id); external, javascript: and data: links are not allowed";
  }
  if (name === "attributename" && /href/i.test(value)) {
    return "Animating links is not allowed";
  }
  if (DANGEROUS_SCHEME_RE.test(value)) {
    return "javascript: and data: links are not allowed";
  }
  if (name === "style" || /url\s*\(/i.test(value)) return cssProblem(value);
  return null;
}

/** First problem in the SVG, or null when it is well-formed and safe. */
export function findSvgProblem(svg: string): string | null {
  const declaration = XML_DECL_RE.exec(svg);
  let pos = declaration ? declaration[0].length : 0;
  const stack: string[] = [];
  let rootClosed = false;
  let sawRoot = false;

  while (pos < svg.length) {
    const lt = svg.indexOf("<", pos);
    const text = svg.slice(pos, lt === -1 ? svg.length : lt);

    if (text.trim()) {
      if (!sawRoot || rootClosed)
        return "Only one <svg> element is allowed, with nothing around it";
      if (BAD_AMP_RE.test(text) || decodeEntities(text) === null) {
        return "Write & as &amp; in text";
      }
      if (stack.at(-1) === "style") {
        const problem = cssProblem(decodeEntities(text) ?? "");
        if (problem) return problem;
      }
    }
    if (lt === -1) break;

    if (svg.startsWith("<!--", lt)) {
      const end = svg.indexOf("-->", lt + 4);
      if (end === -1) return "A comment is never closed (missing -->)";
      pos = end + 3;
      continue;
    }
    if (svg.startsWith("<!", lt)) {
      return "DOCTYPE, ENTITY and CDATA sections are not allowed";
    }
    if (svg.startsWith("<?", lt)) {
      return "Processing instructions (<?…?>) are only allowed as the first line";
    }

    TAG_RE.lastIndex = lt;
    const tag = TAG_RE.exec(svg);
    if (!tag) {
      return `Malformed tag near "${svg.slice(lt, lt + 30).replace(/\s+/g, " ")}…" (check quotes and < >)`;
    }
    const [whole, closing, name, attrs, selfClosing] = tag;
    const element = localName(name!);
    pos = lt + whole.length;

    if (FORBIDDEN_ELEMENTS.has(element)) {
      return `<${name}> elements are not allowed in illustrations`;
    }

    if (closing) {
      if (attrs || selfClosing) return `Malformed closing tag </${name}>`;
      const open = stack.pop();
      if (open !== element) {
        return open
          ? `</${name}> does not match the open <${open}> tag`
          : `</${name}> has no matching opening tag`;
      }
      if (stack.length === 0) rootClosed = true;
      continue;
    }

    if (rootClosed)
      return "Only one <svg> element is allowed, with nothing around it";
    if (!sawRoot && element !== "svg")
      return "The SVG must start with an <svg> tag";
    sawRoot = true;

    const seen = new Set<string>();
    for (const attr of attrs!.matchAll(ATTR_RE)) {
      const attrName = attr[1]!;
      if (seen.has(attrName))
        return `The attribute "${attrName}" appears twice on <${name}>`;
      seen.add(attrName);
      const problem = attributeProblem(attrName, attr[2] ?? attr[3] ?? "");
      if (problem) return problem;
    }

    if (!selfClosing) stack.push(element);
    else if (stack.length === 0) rootClosed = true;
  }

  if (!sawRoot) return "The SVG must start with an <svg> tag";
  if (stack.length > 0) return `<${stack.at(-1)}> is never closed`;
  return null;
}
