import { Skeleton } from "@/components/ui/skeleton";

export default function PricingDetailsLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-2 h-9 w-72" />
      <Skeleton className="mt-3 h-4 w-40" />
      <Skeleton className="mt-10 h-6 w-full" />
      <div className="mt-6 grid gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </main>
  );
}
