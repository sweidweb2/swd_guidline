import { describe, expect, it } from "vitest";

import { isRichTextEmpty, sanitizeRichText } from "@/lib/rich-text/sanitize";

describe("sanitizeRichText", () => {
  it("keeps basic formatting", () => {
    const html =
      "<p><strong>Bold</strong> <em>italic</em> <u>under</u></p><ul><li>One</li></ul><ol><li>Two</li></ol>";
    expect(sanitizeRichText(html)).toBe(html);
  });

  it("keeps allowed font sizes only", () => {
    expect(
      sanitizeRichText('<p><span style="font-size: 20px">Large</span></p>'),
    ).toBe('<p><span style="font-size:20px">Large</span></p>');
    expect(
      sanitizeRichText('<p><span style="font-size: 200px">Big</span></p>'),
    ).toBe("<p><span>Big</span></p>");
  });

  it("accepts the editor's own font-size output", () => {
    expect(
      sanitizeRichText('<p><span style="font-size: 20px;">Large</span></p>'),
    ).toBe('<p><span style="font-size:20px">Large</span></p>');
  });

  it("drops other styles and attributes", () => {
    expect(
      sanitizeRichText(
        '<p class="x" onclick="alert(1)"><span style="color:red;font-size:14px">Hi</span></p>',
      ),
    ).toBe('<p><span style="font-size:14px">Hi</span></p>');
  });

  it("removes scripts, iframes and event handlers entirely", () => {
    expect(
      sanitizeRichText(
        '<p>Safe</p><script>alert(1)</script><img src=x onerror="alert(1)"><iframe src="https://evil.example"></iframe>',
      ),
    ).toBe("<p>Safe</p>");
  });

  it("strips links but keeps their text", () => {
    expect(
      sanitizeRichText('<p><a href="javascript:alert(1)">Click</a></p>'),
    ).toBe("<p>Click</p>");
  });
});

describe("sanitizeRichText with links", () => {
  it("keeps http(s) and mailto links, opening in a new tab", () => {
    expect(
      sanitizeRichText(
        '<ul><li><a href="https://example.com/a?b=1" class="x" onclick="alert(1)">Ex</a></li></ul>',
        { links: true },
      ),
    ).toBe(
      '<ul><li><a href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer nofollow">Ex</a></li></ul>',
    );
    expect(
      sanitizeRichText('<p><a href="mailto:a@b.co">Mail</a></p>', {
        links: true,
      }),
    ).toContain('href="mailto:a@b.co"');
  });

  it("turns unsafe links into plain text", () => {
    for (const href of [
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "data:text/html,x",
      "//evil.example",
      "/relative",
    ]) {
      expect(
        sanitizeRichText(`<p><a href="${href}">X</a></p>`, { links: true }),
      ).toBe("<p><span>X</span></p>");
    }
  });
});

describe("sanitizeRichText colors", () => {
  it("keeps palette colors and normalizes rgb() to hex", () => {
    expect(
      sanitizeRichText('<p><span style="color: #FF0000">Red</span></p>'),
    ).toBe('<p><span style="color:#ff0000">Red</span></p>');
    expect(
      sanitizeRichText(
        '<p><span style="color: rgb(74, 134, 232); font-size: 20px;">Blue</span></p>',
      ),
    ).toBe('<p><span style="color:#4a86e8;font-size:20px">Blue</span></p>');
  });

  it("drops colors outside the palette and anything sneaky", () => {
    expect(
      sanitizeRichText('<p><span style="color: #123456">X</span></p>'),
    ).toBe("<p><span>X</span></p>");
    expect(
      sanitizeRichText(
        '<p><span style="color: red; background: url(https://x.example)">X</span></p>',
      ),
    ).toBe("<p><span>X</span></p>");
    expect(
      sanitizeRichText(
        '<p><span style="color:#ff0000&quot; onmouseover=&quot;alert(1)">X</span></p>',
      ),
    ).toBe("<p><span>X</span></p>");
  });

  it("does not allow style on other tags", () => {
    expect(sanitizeRichText('<p style="color:#ff0000">X</p>')).toBe("<p>X</p>");
  });
});

describe("isRichTextEmpty", () => {
  it("detects empty editor output", () => {
    expect(isRichTextEmpty("")).toBe(true);
    expect(isRichTextEmpty("<p></p>")).toBe(true);
    expect(isRichTextEmpty("<p>&nbsp; </p>")).toBe(true);
    expect(isRichTextEmpty("<p>Hello</p>")).toBe(false);
  });
});

describe("highlights", () => {
  it("keeps highlighter colours as background-color", () => {
    expect(
      sanitizeRichText(
        '<p><span style="background-color: rgb(255, 229, 153)">key</span></p>',
      ),
    ).toBe('<p><span style="background-color:#ffe599">key</span></p>');
  });

  it("drops other background colours and unsafe values", () => {
    expect(
      sanitizeRichText(
        '<p><span style="background-color:#000000">a</span><span style="background-color:url(x)">b</span></p>',
      ),
    ).toBe("<p><span>a</span><span>b</span></p>");
  });
});
