import type { CSSProperties } from "react";

import { SCOPE_DEFINITION_ACCENT } from "../config";

/** What visitors see on a doc page — also the admin's Preview. HTML is sanitized. */
export function DocView({
  name,
  descriptionHtml,
  bodyHtml,
}: {
  name: string;
  descriptionHtml: string;
  bodyHtml: string;
}) {
  return (
    <article className="mt-6">
      <p
        className="lifecycle-step flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase"
        style={{ "--lc-accent": SCOPE_DEFINITION_ACCENT } as CSSProperties}
      >
        <span
          aria-hidden
          className="h-px w-5 rounded-full"
          style={{ background: SCOPE_DEFINITION_ACCENT }}
        />
        Scope definition · Document
      </p>
      <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
        {name}
      </h1>
      {descriptionHtml ? (
        <div
          className="rich-text mt-5 text-muted-foreground sm:text-[1.1rem]"
          dangerouslySetInnerHTML={{ __html: descriptionHtml }}
        />
      ) : null}
      {bodyHtml ? (
        <>
          <hr className="my-8 border-border/70 sm:my-10" />
          <div
            className="rich-text text-foreground"
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        </>
      ) : null}
      {!descriptionHtml && !bodyHtml ? (
        <p className="mt-6 text-muted-foreground italic">
          This document has no content yet.
        </p>
      ) : null}
    </article>
  );
}
