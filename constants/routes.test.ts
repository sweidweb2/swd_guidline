import { describe, expect, it } from "vitest";

import { publicPath, ROUTES } from "@/constants/routes";
import { pageAlternates, siteUrl } from "@/lib/seo/alternates";

describe("publicPath", () => {
  it("maps home and slugs without locale prefix", () => {
    expect(publicPath()).toBe(ROUTES.home);
    expect(publicPath("")).toBe("/");
    expect(publicPath("inspirations")).toBe("/inspirations");
    expect(publicPath("sections")).toBe("/sections");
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
