import { Skeleton } from "@/components/ui/skeleton";

export default function AboutLoading() {
  return (
    <main className="flex w-full flex-1 flex-col items-center px-4 pt-12 pb-10 sm:px-6 sm:pt-16 lg:pt-20">
      <Skeleton className="h-6 w-44 rounded-full" />
      <Skeleton className="mt-6 h-12 w-full max-w-2xl" />
      <Skeleton className="mt-3 h-12 w-full max-w-xl" />
      <Skeleton className="mt-6 h-5 w-full max-w-2xl" />
      <Skeleton className="mt-2 h-5 w-full max-w-lg" />
      <div className="mt-8 flex gap-3">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-10 w-36" />
      </div>
      <Skeleton className="mt-12 aspect-[1752/897] w-full max-w-6xl rounded-3xl" />
    </main>
  );
}
