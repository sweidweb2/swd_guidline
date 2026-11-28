import { Skeleton } from "@/components/ui/skeleton";

export default function InspirationsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="mb-6 max-w-2xl space-y-3 sm:mb-8">
        <Skeleton className="h-9 w-48 sm:h-10" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-8">
        <div className="flex gap-2 lg:flex-col lg:gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-44 shrink-0 lg:w-full" />
          ))}
        </div>
        <Skeleton className="min-h-[28rem] w-full flex-1 rounded-xl sm:min-h-[32rem] lg:min-h-[36rem]" />
      </div>
    </main>
  );
}
