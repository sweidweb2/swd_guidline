import { Skeleton } from "@/components/ui/skeleton";

export default function IllustrationsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-5 w-20" />
      <Skeleton className="mt-4 h-9 w-48" />
      <Skeleton className="mt-3 h-4 w-28" />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="aspect-square rounded-xl" />
        ))}
      </div>
    </main>
  );
}
