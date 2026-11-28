import { Skeleton } from "@/components/ui/skeleton";

export default function SectionsLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[4.5rem_minmax(0,1fr)] md:gap-6">
        <div className="flex gap-2 md:flex-col">
          <Skeleton className="size-11 shrink-0 rounded-lg" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-5 w-full max-w-lg" />
          <Skeleton className="h-64 w-full rounded-xl sm:h-80" />
        </div>
      </div>
    </main>
  );
}
