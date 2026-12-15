import { Skeleton } from "@/components/ui/skeleton";

export default function PromptsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-3 h-4 w-56" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[20rem_1fr]">
        <div className="grid gap-2">
          <Skeleton className="h-9" />
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </main>
  );
}
