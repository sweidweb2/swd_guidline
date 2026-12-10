"use client";

import { CheckIcon, CopyIcon } from "lucide-react";

import { useCopySvg } from "@/components/media/use-copy-svg";
import { Button } from "@/components/ui/button";

/** Copies the SVG markup exactly as saved. */
export function CopySvgButton({ svg, name }: { svg: string; name: string }) {
  const { copied, copy } = useCopySvg();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => copy(svg)}
      aria-label={`Copy ${name} SVG`}
      title="Copy SVG"
      className="size-11 shrink-0 sm:size-8"
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
    </Button>
  );
}
