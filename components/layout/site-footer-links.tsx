"use client";

import Link from "next/link";

import type { FooterLink } from "@/components/layout/site-footer-labels";
import { useSession } from "@/hooks/use-session";

/**
 * A footer column of links. Sign-in-only links stay hidden until the session
 * (shared with the navbar's request) says the visitor is signed in; a column
 * left with no visible links is not rendered at all.
 */
export function FooterLinkList({
  heading,
  links,
}: {
  heading: string;
  links: FooterLink[];
}) {
  const authenticated = useSession()?.authenticated === true;
  const visible = authenticated
    ? links
    : links.filter((link) => !link.signedInOnly);

  // A column whose links are all private disappears with its heading.
  if (visible.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="font-heading text-sm font-semibold tracking-tight">
        {heading}
      </h2>
      <ul className="space-y-1">
        {visible.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
