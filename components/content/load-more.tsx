"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Bottom of a paged list: loads the next page automatically when it comes
 * within ~1 screen of the viewport, and is also a real button (keyboard,
 * screen readers, or if the observer isn't available).
 */
export function LoadMore({
  remaining,
  onLoadMore,
  shown,
  label = "items",
}: {
  remaining: number;
  onLoadMore: () => void;
  /** Re-checks visibility after each page, so a tall screen keeps filling. */
  shown: number;
  label?: string;
}) {
  const [element, setElement] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!element || remaining <= 0 || !("IntersectionObserver" in window)) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onLoadMore();
      },
      { rootMargin: "0px 0px 800px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, remaining, onLoadMore, shown]);

  if (remaining <= 0) return null;

  return (
    <div ref={setElement} className="flex justify-center pt-2">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 sm:min-h-9"
        onClick={onLoadMore}
      >
        <ChevronDownIcon />
        Show more · {remaining} {label} left
      </Button>
    </div>
  );
}
