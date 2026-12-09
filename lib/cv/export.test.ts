import { describe, expect, it } from "vitest";

import {
  buildCvHtml,
  buildCvPdfDefinition,
  cvContactItems,
  cvFileBase,
} from "@/lib/cv/export";
import type { Cv } from "@/types/cv";

const cv: Cv = {
  id: "1",
  userId: "u",
  name: "Ali <Sweid>",
  jobTitle: "Web developer",
  address: "Beirut, Lebanon",
  email: "ali@example.com",
  phone: "+961 70 123 456",
  linkedinUrl: "https://www.linkedin.com/in/ali-sweid",
  sections: [
    {
      id: "s1",
      name: "Experience",
      body: "<p>Built <strong>things</strong></p>",
      order: 1,
    },
  ],
};

describe("cv export", () => {
  it("makes safe file names", () => {
    expect(cvFileBase("Ali Sweid — Front-end")).toBe("ali-sweid-front-end-cv");
    expect(cvFileBase("!!!")).toBe("cv-cv");
  });

  it("lists contacts with links", () => {
    expect(cvContactItems(cv).map((c) => c.href)).toEqual([
      "mailto:ali@example.com",
      "tel:+96170123456",
      undefined,
      "https://www.linkedin.com/in/ali-sweid",
    ]);
  });

  it("builds escaped standalone HTML", () => {
    const html = buildCvHtml(cv);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<h1>Ali &lt;Sweid&gt;</h1>");
    expect(html).not.toContain("<Sweid>");
    expect(html).toContain("<h2>Experience</h2>\n      <hr>");
    expect(html).toContain("<strong>things</strong>");
  });

  it("builds a pdf definition with converted sections", () => {
    const def = buildCvPdfDefinition(cv, (html) => ({
      text: `converted:${html}`,
    }));
    const flat = JSON.stringify(def.content);
    expect(flat).toContain("EXPERIENCE");
    expect(flat).toContain("converted:<p>Built <strong>things</strong></p>");
    expect(flat).toContain("mailto:ali@example.com");
  });
});

describe("pdf page breaks", () => {
  it("breaks before the blocks the sheets start pages with", () => {
    const def = buildCvPdfDefinition(cv, (html) => ({ text: html }), {
      split: (html) => [html, "<p>second</p>"],
      pageStarts: ["s1-1"],
    });
    const broken = (def.content as Record<string, unknown>[]).filter(
      (n) => n.pageBreak === "before",
    );
    expect(broken).toHaveLength(1);
    expect(broken[0]!.text).toBe("<p>second</p>");
  });
});
