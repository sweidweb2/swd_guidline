export function PhaseNumber({ value }: { value: number }) {
  return (
    <span
      aria-hidden
      className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-[#4FA8C0]/15 px-2 text-xs font-semibold text-[#2f7d92] tabular-nums dark:bg-[#4FA8C0]/20 dark:text-[#84c6d8]"
    >
      {String(value).padStart(2, "0")}
    </span>
  );
}
