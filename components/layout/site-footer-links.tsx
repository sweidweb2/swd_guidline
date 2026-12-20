import Link from "next/link";

import type { FooterLink } from "@/components/layout/site-footer-labels";

/** A footer column of links; an empty column is not rendered at all. */
export function FooterLinkList({
  heading,
  links,
}: {
  heading: string;
  links: FooterLink[];
}) {
  if (links.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="font-heading text-sm font-semibold tracking-tight">
        {heading}
      </h2>
      <ul className="space-y-1">
        {links.map((link) => (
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
