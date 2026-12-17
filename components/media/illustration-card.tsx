import type { ReactNode } from "react";

import { CopySvgButton } from "@/components/media/copy-svg-button";
import { IllustrationPreview } from "@/components/media/illustration-preview";
import { cn } from "@/lib/utils";
import type { Illustration } from "@/types/illustration";

/** Square illustration card: the drawing, its name and a copy button. */
export function IllustrationCard({
  illustration,
  actions,
  tools,
}: {
  illustration: Illustration;
  /** Edit-mode menu, shown over the preview's top-right corner. */
  actions?: ReactNode;
  /** Edit-mode buttons shown before Copy (e.g. recolor). */
  tools?: ReactNode;
}) {
  return (
    <article
      className={cn(
        "relative flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-3",
      )}
    >
      <IllustrationPreview svg={illustration.svg} name={illustration.name} />
      {actions ? <div className="absolute top-5 right-5">{actions}</div> : null}
      <div className="flex items-center justify-between gap-2 px-1">
        <h3 className="min-w-0 truncate font-heading text-sm font-semibold tracking-tight text-foreground">
          {illustration.name}
        </h3>
        <div className="flex shrink-0 gap-1.5">
          {tools}
          <CopySvgButton svg={illustration.svg} name={illustration.name} />
        </div>
      </div>
    </article>
  );
}
