import { Skeleton } from "@/components/ui/skeleton";

export default function PricingLoading() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-6 h-4 w-20" />
      <Skeleton className="mt-4 h-10 w-1/2 sm:h-11" />
      <div className="mt-8 grid gap-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="mt-8 h-48 w-full rounded-xl" />
    </main>
  );
}
