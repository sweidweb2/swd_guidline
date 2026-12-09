"use client";

import { useCallback, useState } from "react";
import Image, { type ImageProps } from "next/image";

import { cn } from "@/lib/utils";

/**
 * next/image that stays invisible until loaded, then fades in. Used for
 * transparent cut-out art, where a blur placeholder shows as a grey box.
 */
export function FadeInImage({ alt, className, onLoad, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);

  // Cached images can finish before hydration, so onLoad never fires.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <Image
      {...props}
      alt={alt}
      ref={ref}
      placeholder="empty"
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
      }}
      className={cn(
        "transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none",
        loaded ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className,
      )}
    />
  );
}
