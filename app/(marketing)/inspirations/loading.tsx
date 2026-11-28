import { Skeleton } from "@/components/ui/skeleton";

export default function InspirationsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="mb-8 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_minmax(0,28rem)_1fr] sm:gap-4">
        <div className="hidden sm:block" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Skeleton className="h-11 w-full sm:h-9" />
          <Skeleton className="h-11 w-full sm:h-9" />
        </div>
        <Skeleton className="h-11 w-full sm:ml-auto sm:h-9 sm:w-40" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    </main>
  );
}
