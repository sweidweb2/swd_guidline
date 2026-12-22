import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MarkdownPreview } from "@/components/prompts/markdown-preview";

const html = (source: string) =>
  renderToStaticMarkup(<MarkdownPreview source={source} />);

describe("==highlight== in markdown", () => {
  it("wraps the text in <mark>", () => {
    expect(html("a ==key point== b")).toContain(
      '<mark class="md-highlight">key point</mark>',
    );
  });

  it("works across inline formatting", () => {
    expect(html("==see **this** now==")).toContain(
      '<mark class="md-highlight">see <strong>this</strong> now</mark>',
    );
  });

  it("handles several highlights in one line", () => {
    const out = html("==a== and ==b==");
    expect(out.match(/<mark/g)).toHaveLength(2);
  });

  it("works inside lists and tables", () => {
    expect(html("- ==item==")).toContain("<li><mark");
    expect(html("| a |\n| - |\n| ==cell== |")).toContain("<td><mark");
  });

  it("leaves code, unpaired and empty markers alone", () => {
    expect(html("`==not==`")).toContain("<code>==not==</code>");
    expect(html("a == b")).not.toContain("<mark");
    expect(html("a ==b")).toContain("a ==b");
    expect(html("x ==== y")).not.toContain("<mark");
  });

  it("needs text right inside the markers (a == b stays plain)", () => {
    expect(html("a == b == c")).not.toContain("<mark");
    expect(html("==**bold**==")).toContain(
      '<mark class="md-highlight"><strong>bold</strong></mark>',
    );
  });

  it("works across lines of one paragraph", () => {
    expect(html("==line one\nline two==")).toContain(
      '<mark class="md-highlight">line one\nline two</mark>',
    );
  });

  it("never lets HTML through", () => {
    expect(html("==<script>x</script>==")).not.toContain("<script>");
  });
});
