import { cn } from "@/lib/utils";

/** Shared empty state for inspiration lists (grid + browser). */
export function InspirationsEmpty({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 px-6 py-12 text-center",
        className,
      )}
    >
      <p className="font-heading text-base font-semibold text-foreground">
        No inspirations yet
      </p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground text-pretty">
        When an admin adds a site path and category, it will show up here.
      </p>
    </div>
  );
}
