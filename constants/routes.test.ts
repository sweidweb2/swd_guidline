import { describe, expect, it } from "vitest";

import { isSignedInOnlyPath, publicPath, ROUTES } from "@/constants/routes";
import { pageAlternates, siteUrl } from "@/lib/seo/alternates";

describe("publicPath", () => {
  it("maps home and slugs without locale prefix", () => {
    expect(publicPath()).toBe(ROUTES.home);
    expect(publicPath("")).toBe("/");
    expect(publicPath("inspirations")).toBe("/inspirations");
    expect(publicPath("about")).toBe("/about");
    expect(publicPath("portfolio")).toBe("/portfolio");
    expect(publicPath("client-discovery")).toBe(ROUTES.clientDiscovery);
    expect(publicPath("scope-definition")).toBe(ROUTES.scopeDefinition);
    expect(publicPath("pricing-guide")).toBe(ROUTES.pricingGuide);
  });
});

describe("siteUrl / pageAlternates", () => {
  it("builds canonical paths", () => {
    expect(siteUrl("/")).toBe("/");
    expect(siteUrl("/docs")).toBe("/docs");
    expect(pageAlternates("/").canonical).toBe("/");
  });
});

describe("isSignedInOnlyPath", () => {
  it("matches the private pages and their subpages", () => {
    expect(isSignedInOnlyPath("/pricings")).toBe(true);
    expect(isSignedInOnlyPath("/pricings/abc")).toBe(true);
    expect(isSignedInOnlyPath("/standards")).toBe(true);
    expect(isSignedInOnlyPath("/prompts")).toBe(true);
    expect(isSignedInOnlyPath("/researches")).toBe(true);
    expect(isSignedInOnlyPath(`/researches/${"a".repeat(8)}`)).toBe(true);
    expect(isSignedInOnlyPath("/media/illustrations")).toBe(true);
  });
  it("leaves public pages alone", () => {
    expect(isSignedInOnlyPath("/")).toBe(false);
    expect(isSignedInOnlyPath("/pricing-guide")).toBe(false);
    expect(isSignedInOnlyPath("/pricingsx")).toBe(false);
    expect(isSignedInOnlyPath("/about")).toBe(false);
  });
});
