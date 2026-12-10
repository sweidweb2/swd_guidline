import { describe, expect, it } from "vitest";

import { findSvgProblem } from "@/lib/svg-safety";
import { illustrationSchema } from "@/validations/illustration";

const ok = (inner: string, attrs = 'xmlns="http://www.w3.org/2000/svg"') =>
  `<svg ${attrs}>${inner}</svg>`;

describe("findSvgProblem — accepts real-world SVGs", () => {
  it.each([
    [
      "plain shapes",
      ok('<rect x="1" y="1" width="4" height="4" fill="#e32526"/>'),
    ],
    [
      "xml declaration",
      `<?xml version="1.0" encoding="UTF-8"?>\n${ok('<circle r="2"/>')}`,
    ],
    ["comments", ok('<!-- a note --><path d="M0 0h4"/>')],
    [
      "nested svg + defs + internal refs",
      ok(
        '<defs><filter id="f"><feDropShadow flood-color="#0f172a"/></filter><clipPath id="c"><rect width="2" height="2"/></clipPath></defs><g filter="url(#f)" clip-path="url(#c)"><svg x="1" y="1" viewBox="0 0 24 24"><path d="M1 1"/></svg></g>',
      ),
    ],
    [
      "use with #id",
      ok(
        '<use href="#c"/><use xlink:href="#c"/>',
        'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"',
      ),
    ],
    ["text with entities", ok("<text>R&amp;D &lt;3 &#169;</text>")],
    [
      "style block with internal url",
      ok('<style>.a{fill:#000;filter:url(#f)}</style><rect class="a"/>'),
    ],
    ["single-quoted attributes", ok("<rect fill='#fff' width='2'/>")],
  ])("%s", (_, svg) => {
    expect(findSvgProblem(svg)).toBeNull();
  });
});

describe("findSvgProblem — rejects malicious or broken input", () => {
  it.each([
    ["script element", ok("<script>alert(1)</script>")],
    ["namespaced script", ok("<svg:script>alert(1)</svg:script>")],
    ["uppercase script", ok("<SCRIPT>alert(1)</SCRIPT>")],
    ["event handler", ok('<rect onclick="alert(1)"/>')],
    ["onload on root", '<svg onload="alert(1)"><rect/></svg>'],
    ["event handler, odd spacing", ok("<rect\nonmouseover = 'x()'/>")],
    ["foreignObject html", ok("<foreignObject><div>hi</div></foreignObject>")],
    ["iframe", ok('<iframe src="https://evil.test"/>')],
    ["javascript href", ok('<a href="javascript:alert(1)"><text>x</text></a>')],
    [
      "entity-encoded javascript",
      ok('<a href="&#106;avascript:alert(1)"><text>x</text></a>'),
    ],
    ["external href", ok('<use href="https://evil.test/x.svg#a"/>')],
    ["external image", ok('<image href="https://evil.test/track.png"/>')],
    ["data uri", ok('<image href="data:text/html;base64,PHNjcmlwdD4="/>')],
    [
      "animated href",
      ok('<a><set attributeName="href" to="javascript:alert(1)"/></a>'),
    ],
    ["css import", ok("<style>@import url(https://evil.test/a.css);</style>")],
    ["css external url", ok('<rect style="fill:url(https://evil.test/x)"/>')],
    // String.raw keeps the CSS escape literal: \6a decodes to "j".
    [
      "css escaped javascript",
      ok(String.raw`<style>.a{cursor:\6a avascript:x}</style>`),
    ],
    [
      "css comment-split javascript",
      ok('<rect style="fill:java/**/script:x"/>'),
    ],
    ["doctype / entities", '<!DOCTYPE svg [<!ENTITY a "aaaa">]><svg>&a;</svg>'],
    ["cdata", ok("<style><![CDATA[.a{}]]></style>")],
    ["unknown entity", ok("<text>&nbsp;</text>")],
    ["bare ampersand", ok("<text>R&D</text>")],
    ["processing instruction", ok('<?xml-stylesheet href="x.css"?>')],
    ["unclosed tag", "<svg><g><rect/></svg>"],
    ["mismatched tags", "<svg><g></rect></svg>"],
    ["unquoted attribute", "<svg><rect width=4/></svg>"],
    ["duplicate attribute", '<svg><rect fill="#000" fill="#fff"/></svg>'],
    ["two roots", "<svg></svg><svg></svg>"],
    ["html root", "<html><svg></svg></html>"],
    ["stray <", ok("<text>a < b</text>")],
  ])("%s", (_, svg) => {
    expect(findSvgProblem(svg)).toEqual(expect.any(String));
  });
});

describe("illustrationSchema", () => {
  const svg = ok('<rect width="1" height="1"/>');

  it("normalizes names and accepts multilingual letters", () => {
    expect(
      illustrationSchema.parse({ name: "  Grow   revenue ", svg }).name,
    ).toBe("Grow revenue");
    expect(
      illustrationSchema.safeParse({ name: "نمو الإيرادات", svg }).success,
    ).toBe(true);
  });

  it.each(["<b>x</b>", "x\u0000y", "-leading dash", "emoji 🚀", "a"])(
    "rejects the name %j",
    (name) => {
      expect(illustrationSchema.safeParse({ name, svg }).success).toBe(false);
    },
  );

  it("surfaces the SVG problem as the error message", () => {
    const result = illustrationSchema.safeParse({
      name: "Bad",
      svg: ok('<rect onclick="x()"/>'),
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/event handler/i);
  });
});
