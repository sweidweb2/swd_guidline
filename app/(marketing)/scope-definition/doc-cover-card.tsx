import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRightIcon, FileTextIcon } from "lucide-react";

import { scopeDefinitionDocPath } from "@/constants/routes";
import type { ScopeDefinitionDocCover } from "@/types/scope-definition";

import { SCOPE_DEFINITION_ACCENT } from "./config";

/** Cover card for a doc; the whole card links to its details page. */
export function DocCoverCard({
  doc,
  cta = "Read",
}: {
  doc: ScopeDefinitionDocCover;
  cta?: string;
}) {
  return (
    <article
      className="group relative flex h-full flex-col rounded-xl border border-border/80 bg-card/80 p-5 transition-[transform,box-shadow,border-color] duration-300 ease-out focus-within:ring-3 focus-within:ring-ring/50 hover:-translate-y-0.5 hover:border-[color:var(--lc-accent)]/50 hover:shadow-[0_16px_32px_-20px_rgba(18,18,18,0.3)] dark:border-white/[0.08] dark:bg-[#1a1a1a]"
      style={{ "--lc-accent": SCOPE_DEFINITION_ACCENT } as CSSProperties}
    >
      <span
        aria-hidden
        className="mb-4 flex size-10 items-center justify-center rounded-lg"
        style={{
          background: `color-mix(in srgb, ${SCOPE_DEFINITION_ACCENT} 16%, transparent)`,
          color: SCOPE_DEFINITION_ACCENT,
        }}
      >
        <FileTextIcon className="size-5" />
      </span>
      <h3 className="line-clamp-2 font-heading text-base leading-snug font-semibold text-foreground">
        <Link
          href={scopeDefinitionDocPath(doc.id)}
          className="outline-none after:absolute after:inset-0 after:z-10 after:rounded-xl after:content-['']"
        >
          {doc.coverName}
        </Link>
      </h3>
      {doc.coverDescription ? (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {doc.coverDescription}
        </p>
      ) : null}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-foreground">
        {cta}
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </article>
  );
}
