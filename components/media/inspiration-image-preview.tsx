"use client";

import Image from "next/image";
import { ExternalLinkIcon, Maximize2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IMAGE_ORIENTATION_LABELS } from "@/constants/inspiration-images";
import { cn } from "@/lib/utils";
import type { InspirationImage } from "@/types/inspiration-image";

/**
 * Hover button (always visible on touch screens) that opens the full,
 * uncropped image in a modal.
 */
export function InspirationImagePreview({
  image,
  className,
}: {
  image: InspirationImage;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Preview ${image.category} image`}
          className={cn(
            "flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm",
            "opacity-0 transition-[opacity,background-color] duration-200 group-hover:opacity-100 hover:bg-black/75",
            "focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none",
            "[@media(hover:none)]:opacity-100",
            className,
          )}
        >
          <Maximize2Icon className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="gap-3 p-3 sm:max-w-5xl sm:p-4">
        <div className="flex min-h-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
          <Image
            src={image.imageUrl}
            alt={`${image.category} inspiration`}
            width={2560}
            height={2560}
            sizes="(min-width: 1024px) 64rem, 100vw"
            className="h-auto max-h-[75vh] w-auto max-w-full object-contain"
          />
        </div>
        <div className="flex items-center justify-between gap-3 pr-1">
          <div className="min-w-0">
            <DialogTitle className="truncate font-heading text-base font-semibold">
              {image.category}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {IMAGE_ORIENTATION_LABELS[image.orientation]}
            </DialogDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href={image.imageUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon />
              Open original
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
