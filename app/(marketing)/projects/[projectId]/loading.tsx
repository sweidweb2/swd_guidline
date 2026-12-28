import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectDetailsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-2 h-9 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-40" />
      <Skeleton className="mt-10 h-6 w-24" />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <Skeleton className="mt-8 h-64 rounded-xl" />
    </main>
  );
}
