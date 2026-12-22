/**
 * remark plugin: `==text==` → <mark class="md-highlight">text</mark>
 * (the syntax Obsidian and many markdown editors use). Works across inline
 * formatting (`==see **this**==`), never inside code, and leaves unpaired
 * or space-padded `==` (as in "a == b") as plain text. No raw HTML
 * involved, so output stays safe.
 */

type MdNode = {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: Record<string, unknown>;
};

const MARK = "==";

function highlightNode(): MdNode {
  return {
    type: "highlight",
    data: { hName: "mark", hProperties: { className: ["md-highlight"] } },
    children: [],
  };
}

const isSpace = (ch: string | undefined) => ch !== undefined && /\s/.test(ch);

/** Last character of a node's visible text ("" if none / not plain text). */
function lastChar(node: MdNode | undefined): string | undefined {
  if (!node) return undefined;
  if (node.type === "text") return node.value?.slice(-1);
  return "x"; // formatting, links… count as text, not space
}

/** First character after `index` in `children` ("" if nothing follows). */
function nextChar(children: MdNode[], index: number): string | undefined {
  const next = children[index + 1];
  if (!next) return undefined;
  if (next.type === "text") return next.value?.charAt(0);
  return "x";
}

/**
 * Rebuilds a parent's children with highlight nodes around `==…==`. Like
 * bold, an opening `==` must touch text on its right and a closing one on
 * its left, so "a == b == c" stays plain text.
 */
function processChildren(children: MdNode[]): MdNode[] {
  const out: MdNode[] = [];
  let open: MdNode | null = null;

  const push = (node: MdNode) =>
    open ? open.children!.push(node) : out.push(node);
  const literal = () => push({ type: "text", value: MARK });

  children.forEach((child, index) => {
    if (child.type === "text" && child.value?.includes(MARK)) {
      const parts = child.value.split(MARK);
      parts.forEach((part, i) => {
        if (i > 0) {
          const before = parts[i - 1];
          if (open) {
            const prev = before
              ? before.slice(-1)
              : lastChar(open.children![open.children!.length - 1]);
            if (open.children!.length === 0) {
              // Empty pair ("====") stays literal text.
              out.pop();
              out.push({ type: "text", value: MARK + MARK });
              open = null;
            } else if (prev === undefined || isSpace(prev)) {
              literal();
            } else {
              open = null;
            }
          } else {
            const after =
              part || i < parts.length - 1
                ? part.charAt(0) || undefined
                : nextChar(children, index);
            if (after === undefined || isSpace(after)) {
              literal();
            } else {
              open = highlightNode();
              out.push(open);
            }
          }
        }
        if (part) push({ type: "text", value: part });
      });
      return;
    }
    if (child.children) child.children = processChildren(child.children);
    push(child);
  });

  // Unclosed `==`: put the marker and its content back as they were.
  if (open) {
    const unclosed: MdNode = open;
    out.splice(
      out.indexOf(unclosed),
      1,
      { type: "text", value: MARK },
      ...unclosed.children!,
    );
  }
  return out;
}

export function remarkHighlight() {
  return (tree: MdNode) => {
    if (tree.children) tree.children = processChildren(tree.children);
  };
}
