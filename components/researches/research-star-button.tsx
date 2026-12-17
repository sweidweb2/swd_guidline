"use client";

import { useState } from "react";
import { StarIcon } from "lucide-react";
import { toast } from "sonner";

import { setResearchStarred } from "@/actions/researches";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Star toggle; updates at once and rolls back if saving fails. */
export function ResearchStarButton({
  id,
  title,
  starred,
  className,
  onChange,
}: {
  id: string;
  title: string;
  starred: boolean;
  className?: string;
  /** Lets a list re-sort right away. */
  onChange?: (starred: boolean) => void;
}) {
  const [override, setOverride] = useState<boolean | null>(null);
  const value = override ?? starred;

  async function toggle() {
    const next = !value;
    setOverride(next);
    onChange?.(next);
    const result = await setResearchStarred(id, next);
    if (result.status !== "success") {
      setOverride(!next);
      onChange?.(!next);
      toast.error(result.message);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-pressed={value}
      aria-label={value ? `Unstar ${title}` : `Star ${title}`}
      title={value ? "Starred" : "Star"}
      onClick={() => void toggle()}
      className={cn(
        "size-9 bg-background/90 shadow-sm backdrop-blur",
        value && "text-amber-500 hover:text-amber-500",
        className,
      )}
    >
      <StarIcon className={cn(value && "fill-current")} />
    </Button>
  );
}
