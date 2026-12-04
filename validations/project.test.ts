import { describe, expect, it } from "vitest";

import { checkImageFile, sniffImageType } from "@/lib/projects/image-file";
import { projectFormSchema, projectSchema } from "@/validations/project";

const base = {
  name: "Sweid Web",
  description: "",
  githubUrl: "",
  websiteUrl: "",
  order: 1,
};

describe("projectFormSchema", () => {
  it("only needs a name; empty optionals become null", () => {
    expect(projectFormSchema.parse(base)).toEqual({
      name: "Sweid Web",
      description: null,
      githubUrl: null,
      websiteUrl: null,
      order: 1,
    });
  });

  it("rejects a too-short name", () => {
    expect(projectFormSchema.safeParse({ ...base, name: " a " }).success).toBe(
      false,
    );
  });

  it("normalizes GitHub and website links", () => {
    const out = projectFormSchema.parse({
      ...base,
      githubUrl: "http://www.github.com/sweidweb2/swd_guidline/",
      websiteUrl: "example.com/work",
    });
    expect(out.githubUrl).toBe("https://github.com/sweidweb2/swd_guidline");
    expect(out.websiteUrl).toBe("https://example.com/work");
  });

  it.each([
    ["githubUrl", "https://gitlab.com/a/b"],
    ["githubUrl", "github.com/a/b/tree/main"],
    ["websiteUrl", "localhost:3000"],
    ["websiteUrl", "https://user:pw@example.com"],
    ["websiteUrl", "not a domain"],
  ])("rejects bad %s %s", (field, value) => {
    expect(
      projectFormSchema.safeParse({ ...base, [field]: value }).success,
    ).toBe(false);
  });
});

describe("projectSchema imagePath", () => {
  it("accepts only projects/<uuid>.<ext>", () => {
    const ok = {
      ...base,
      imagePath: "projects/0b8c3f5e-1d2a-4b3c-9d8e-7f6a5b4c3d2e.webp",
    };
    expect(projectSchema.safeParse(ok).success).toBe(true);
    expect(
      projectSchema.safeParse({ ...base, imagePath: "../secret.png" }).success,
    ).toBe(false);
    expect(projectSchema.safeParse({ ...base, imagePath: null }).success).toBe(
      true,
    );
  });
});

describe("image file checks", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  it("sniffs real types", () => {
    expect(sniffImageType(png)).toBe("image/png");
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(sniffImageType(new TextEncoder().encode("<svg>"))).toBeNull();
  });

  it("rejects big, wrong-type and renamed files", () => {
    expect(checkImageFile({ size: 100, type: "image/png" }, png)).toMatchObject(
      { ok: true, ext: "png" },
    );
    expect(
      checkImageFile({ size: 6 * 1024 * 1024, type: "image/png" }, png).ok,
    ).toBe(false);
    expect(checkImageFile({ size: 100, type: "image/svg+xml" }, png).ok).toBe(
      false,
    );
    expect(checkImageFile({ size: 100, type: "image/jpeg" }, png).ok).toBe(
      false,
    );
  });
});

describe("re-parsing", () => {
  it("accepts already-parsed values (null optionals)", () => {
    const once = projectFormSchema.parse({
      ...base,
      githubUrl: "github.com/a/b",
    });
    expect(projectSchema.parse({ ...once, imagePath: null })).toEqual({
      ...once,
      imagePath: null,
    });
  });
});

describe("display order", () => {
  it("accepts form strings and rejects bad numbers", () => {
    expect(projectFormSchema.parse({ ...base, order: "3" }).order).toBe(3);
    for (const order of ["0", "-1", "1.5", "61", "abc"]) {
      expect(projectFormSchema.safeParse({ ...base, order }).success).toBe(
        false,
      );
    }
  });
});
