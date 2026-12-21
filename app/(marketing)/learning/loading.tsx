import { Skeleton } from "@/components/ui/skeleton";

/** Card widths vary like real concept names. */
const WIDTHS = [
  "w-32",
  "w-44",
  "w-28",
  "w-52",
  "w-36",
  "w-24",
  "w-48",
  "w-40",
  "w-32",
  "w-56",
  "w-28",
  "w-36",
];

export default function LearningLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-3 h-4 w-64 max-w-full" />
      <div className="mt-6 flex flex-wrap gap-2 sm:gap-3">
        {WIDTHS.map((width, i) => (
          <Skeleton key={i} className={`h-11 rounded-xl sm:h-10 ${width}`} />
        ))}
      </div>
    </main>
  );
}
