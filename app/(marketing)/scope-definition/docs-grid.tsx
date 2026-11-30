import type { ScopeDefinitionDocCover } from "@/types/scope-definition";

import { DocCoverCard } from "./doc-cover-card";

export function DocsGrid({
  docs,
  cta,
}: {
  docs: ScopeDefinitionDocCover[];
  cta?: string;
}) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {docs.map((doc) => (
        <li key={doc.id} className="flex">
          <DocCoverCard doc={doc} cta={cta} />
        </li>
      ))}
    </ul>
  );
}

export function DocsHeading({
  id,
  count,
  children,
}: {
  id: string;
  count: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2
          id={id}
          className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          Documents
        </h2>
        <p className="text-sm text-muted-foreground">
          {count} {count === 1 ? "document" : "documents"}
        </p>
      </div>
      {children}
    </div>
  );
}
