import { Skeleton } from "@/components/ui/skeleton";

export default function DocumentsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-5 w-20" />
      <Skeleton className="mt-4 h-9 w-56" />
      <Skeleton className="mt-3 h-4 w-28" />
      <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton
            key={i}
            className="aspect-square w-[calc(50%-0.375rem)] rounded-xl sm:w-48"
          />
        ))}
      </div>
    </main>
  );
}
