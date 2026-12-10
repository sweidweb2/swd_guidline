import { Skeleton } from "@/components/ui/skeleton";

const FRAMES = ["aspect-[4/3]", "aspect-[3/4]", "aspect-square"];

export default function InspirationImagesLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12"
    >
      <Skeleton className="h-5 w-20" />
      <Skeleton className="mt-4 h-9 w-72" />
      <Skeleton className="mt-3 h-4 w-24" />
      <div className="mt-8 columns-1 gap-4 sm:columns-2 sm:gap-5 lg:columns-3 lg:gap-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            className={`mb-4 w-full break-inside-avoid rounded-xl sm:mb-5 lg:mb-6 ${FRAMES[i % 3]}`}
          />
        ))}
      </div>
    </main>
  );
}
