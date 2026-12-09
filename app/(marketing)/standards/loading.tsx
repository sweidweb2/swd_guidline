import { Skeleton } from "@/components/ui/skeleton";

export default function StandardsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-3 h-4 w-80" />
      <div className="mt-6 grid gap-2 rounded-xl border p-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            className="h-10"
            style={{ marginLeft: (i % 3) * 24 }}
          />
        ))}
      </div>
    </main>
  );
}
