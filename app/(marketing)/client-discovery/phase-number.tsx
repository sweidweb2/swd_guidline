export function PhaseNumber({ value }: { value: number }) {
  return (
    <span
      aria-hidden
      className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-muted px-2 text-xs font-semibold text-foreground tabular-nums"
    >
      {String(value).padStart(2, "0")}
    </span>
  );
}
