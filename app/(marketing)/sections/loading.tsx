import { Skeleton } from "@/components/ui/skeleton";

export default function SectionsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="mb-8 max-w-2xl space-y-3">
        <Skeleton className="h-9 w-40 sm:h-10" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[4.5rem_minmax(0,1fr)] md:gap-6">
        <div className="flex gap-2 md:flex-col">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="size-11 shrink-0 rounded-lg" />
          ))}
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-5 w-full max-w-lg" />
          <Skeleton className="h-[min(100vh,100dvh)] w-full rounded-xl" />
        </div>
      </div>
    </main>
  );
}
