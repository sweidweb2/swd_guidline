import { hostLabel } from "@/lib/url";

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
  const host = hostLabel(url).toLowerCase();
  const isHost = (domain: string) =>
    host === domain || host.endsWith(`.${domain}`);

  if (isHost("instagram.com")) return "instagram";
  if (isHost("x.com") || isHost("twitter.com")) return "x";
  return "other";
}
