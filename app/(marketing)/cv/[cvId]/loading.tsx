import { Skeleton } from "@/components/ui/skeleton";

export default function CvDetailsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16"
    >
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-3 h-5 w-48" />
      <Skeleton className="mt-5 h-4 w-full max-w-md" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="mt-10 grid gap-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ))}
    </main>
  );
}
