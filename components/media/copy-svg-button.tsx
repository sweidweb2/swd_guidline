"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Copies the SVG markup exactly as saved. */
export function CopySvgButton({ svg, name }: { svg: string; name: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(svg);
      setCopied(true);
      toast.success("SVG copied");
    } catch {
      toast.error("Could not copy. Check the browser's clipboard permission.");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={copy}
      aria-label={`Copy ${name} SVG`}
      title="Copy SVG"
      className="size-11 shrink-0 sm:size-8"
    >
      {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
    </Button>
  );
}
