"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

/** Copies SVG markup; `copied` stays true for a moment for the ✓ icon. */
export function useCopySvg() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copy(svg: string) {
    try {
      await navigator.clipboard.writeText(svg);
      setCopied(true);
      toast.success("SVG copied");
    } catch {
      toast.error("Could not copy. Check the browser's clipboard permission.");
    }
  }

  return { copied, copy };
}
