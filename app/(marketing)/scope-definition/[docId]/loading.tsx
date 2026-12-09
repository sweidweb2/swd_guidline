import { Skeleton } from "@/components/ui/skeleton";

export default function ScopeDefinitionDocLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-6 h-4 w-44" />
      <Skeleton className="mt-4 h-10 w-3/4 sm:h-11" />
      <div className="mt-6 grid gap-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
      <Skeleton className="mt-10 h-px w-full" />
      <div className="mt-8 grid gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </main>
  );
}
