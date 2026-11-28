import type { Metadata } from "next";

function siteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return raw && raw.length > 0 ? raw : "";
}

/** Absolute or root-relative public URL for a path. */
export function siteUrl(path: string = "/"): string {
  const normalized =
    path === "/" || path === ""
      ? "/"
      : path.startsWith("/")
        ? path
        : `/${path}`;
  const origin = siteOrigin();
  return origin ? `${origin}${normalized}` : normalized;
}

/** Canonical URL for a marketing page. */
export function pageAlternates(
  path: string = "/",
): NonNullable<Metadata["alternates"]> {
  return {
    canonical: siteUrl(path),
  };
}

export function pageOpenGraph(
  path: string,
  title: string,
  description: string,
): NonNullable<Metadata["openGraph"]> {
  return {
    title,
    description,
    locale: "en_GB",
    url: siteUrl(path),
    type: "website",
  };
}
