export const INSPIRATION_LINK_KINDS = ["instagram", "x", "other"] as const;

export type InspirationLinkKind = (typeof INSPIRATION_LINK_KINDS)[number];

export const ALL_LINK_KINDS_VALUE = "" as const;

export type InspirationLinkKindFilter =
  typeof ALL_LINK_KINDS_VALUE | InspirationLinkKind;

export const INSPIRATION_LINK_KIND_LABELS: Record<InspirationLinkKind, string> =
  {
    instagram: "Instagram",
    x: "X",
    other: "Other links",
  };

export function getInspirationLinkKind(url: string): InspirationLinkKind {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "instagram.com" || host.endsWith(".instagram.com")) {
      return "instagram";
    }
    if (
      host === "x.com" ||
      host.endsWith(".x.com") ||
      host === "twitter.com" ||
      host.endsWith(".twitter.com")
    ) {
      return "x";
    }
  } catch {
    // fall through
  }
  return "other";
}
