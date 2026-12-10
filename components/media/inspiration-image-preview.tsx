"use client";

import Image from "next/image";
import { DownloadIcon, ExternalLinkIcon, Maximize2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IMAGE_ORIENTATION_LABELS } from "@/constants/inspiration-images";
import { inspirationImageDownloadUrl } from "@/lib/inspiration-images/download";
import { cn } from "@/lib/utils";
import type { InspirationImage } from "@/types/inspiration-image";

/** Round overlay button on a tile: shown on hover/focus, always on touch. */
export const TILE_ICON_BUTTON_CLASS = cn(
  "flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm",
  "opacity-0 transition-[opacity,background-color] duration-200 group-hover:opacity-100 hover:bg-black/75",
  "focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none",
  "[@media(hover:none)]:opacity-100",
);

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
          className={cn(TILE_ICON_BUTTON_CLASS, className)}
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
          <div className="flex shrink-0 gap-2">
            <Button asChild variant="outline" size="sm">
              <a
                href={image.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLinkIcon />
                <span className="max-sm:sr-only">Open original</span>
              </a>
            </Button>
            <Button asChild size="sm">
              <a href={inspirationImageDownloadUrl(image)} download>
                <DownloadIcon />
                Download
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Hover button that saves the image file. */
export function InspirationImageDownload({
  image,
  className,
}: {
  image: InspirationImage;
  className?: string;
}) {
  return (
    <a
      href={inspirationImageDownloadUrl(image)}
      download
      aria-label={`Download ${image.category} image`}
      title="Download"
      className={cn(TILE_ICON_BUTTON_CLASS, className)}
    >
      <DownloadIcon className="size-4" />
    </a>
  );
}
