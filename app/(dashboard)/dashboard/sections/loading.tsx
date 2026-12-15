import { Skeleton } from "@/components/ui/skeleton";

export default function SectionsLoading() {
  return (
    <div className="flex flex-col gap-5">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-80" />
      </div>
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
    </div>
  );
}
