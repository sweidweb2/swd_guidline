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
        "relative flex w-full flex-col gap-3 rounded-xl border border-border/80 bg-white/90 p-3",
        "shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_10px_28px_-18px_rgba(18,18,18,0.16)]",
        "dark:border-white/[0.09] dark:bg-brand-dark-raised",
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
