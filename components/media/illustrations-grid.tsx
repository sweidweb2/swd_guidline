import { ShapesIcon } from "lucide-react";

import { IllustrationCard } from "@/components/media/illustration-card";
import type { Illustration } from "@/types/illustration";

export const ILLUSTRATIONS_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

/** Visitor view of the illustrations group. */
export function IllustrationsGrid({
  illustrations,
}: {
  illustrations: Illustration[];
}) {
  if (illustrations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <ShapesIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">
          Illustrations are coming soon
        </p>
      </div>
    );
  }
  return (
    <ul className={ILLUSTRATIONS_GRID}>
      {illustrations.map((illustration) => (
        <li key={illustration.id} className="flex">
          <IllustrationCard illustration={illustration} />
        </li>
      ))}
    </ul>
  );
}
