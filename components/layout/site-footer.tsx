import Link from "next/link";
import type { ComponentType } from "react";

import type { SiteFooterLabels } from "@/components/layout/site-footer-labels";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { LinkedInIcon } from "@/components/brand/linkedin-icon";
import { cn } from "@/lib/utils";

type SiteFooterProps = {
  labels: SiteFooterLabels;
};

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-4 fill-current", className)}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-4 fill-current", className)}
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

const SOCIAL_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  LinkedIn: LinkedInIcon,
  X: XIcon,
  Instagram: InstagramIcon,
};

function FooterLinkList({
  heading,
  links,
}: {
  heading: string;
  links: { href: string; label: string }[];
}) {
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

export function SiteFooter({ labels }: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <p className="font-heading text-base font-semibold tracking-tight">
              {labels.brand}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground text-pretty">
              {labels.tagline}
            </p>
            <div className="space-y-2">
              <p className="font-heading text-sm font-semibold tracking-tight">
                {labels.socialHeading}
              </p>
              <div className="flex flex-wrap gap-1">
                {labels.social.map((item) => {
                  const Icon = SOCIAL_ICONS[item.label];
                  return (
                    <Button
                      key={item.label}
                      variant="ghost"
                      size="icon"
                      className="min-h-11 min-w-11"
                      asChild
                    >
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                      >
                        {Icon ? <Icon className="size-4" /> : item.label}
                      </a>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          {labels.explore.length > 0 ? (
            <FooterLinkList
              heading={labels.exploreHeading}
              links={labels.explore}
            />
          ) : null}
          {labels.programme.length > 0 ? (
            <FooterLinkList
              heading={labels.programmeHeading}
              links={labels.programme}
            />
          ) : null}
          {labels.connect.length > 0 ? (
            <FooterLinkList
              heading={labels.connectHeading}
              links={labels.connect}
            />
          ) : null}
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{labels.copyright}</p>
          <p className="text-xs text-muted-foreground/80 italic">
            {labels.note}
          </p>
        </div>
      </div>
    </footer>
  );
}
