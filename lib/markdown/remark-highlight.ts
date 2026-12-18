/**
 * remark plugin: `==text==` → <mark class="md-highlight">text</mark>
 * (the syntax Obsidian and many markdown editors use). Works across inline
 * formatting (`==see **this**==`), never inside code, and leaves unpaired
 * `==` as plain text. No raw HTML involved, so output stays safe.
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

/** Rebuilds a parent's children with highlight nodes around `==…==`. */
function processChildren(children: MdNode[]): MdNode[] {
  const out: MdNode[] = [];
  let open: MdNode | null = null;

  const push = (node: MdNode) =>
    open ? open.children!.push(node) : out.push(node);

  for (const child of children) {
    if (child.type === "text" && child.value?.includes(MARK)) {
      const parts = child.value.split(MARK);
      parts.forEach((part, i) => {
        if (i > 0) {
          if (open) {
            // Close: an empty pair ("====") stays literal text.
            if (open.children!.length === 0) {
              out.pop();
              out.push({ type: "text", value: MARK + MARK });
            }
            open = null;
          } else {
            open = highlightNode();
            out.push(open);
          }
        }
        if (part) push({ type: "text", value: part });
      });
      continue;
    }
    if (child.children) child.children = processChildren(child.children);
    push(child);
  }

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
