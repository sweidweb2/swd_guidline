import { Skeleton } from "@/components/ui/skeleton";

export default function ResearchesLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12"
    >
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-3 h-4 w-60" />
      <Skeleton className="mt-6 h-10 w-full rounded-lg sm:max-w-md" />
      <div className="mt-5 flex gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-80 rounded-xl" />
        ))}
      </div>
    </main>
  );
}
