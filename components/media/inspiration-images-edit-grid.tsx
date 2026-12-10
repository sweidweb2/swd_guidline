"use client";

import { useState } from "react";
import { ImagePlusIcon } from "lucide-react";

import { InspirationImageActions } from "@/components/media/inspiration-image-actions";
import { InspirationImageFormDialog } from "@/components/media/inspiration-image-form-dialog";
import {
  InspirationImageTile,
  tileHeightRatio,
} from "@/components/media/inspiration-image-tile";
import { Masonry } from "@/components/media/masonry";
import { INSPIRATION_IMAGE_LIMITS } from "@/constants/inspiration-images";
import type { InspirationImage } from "@/types/inspiration-image";

/** Edit-mode masonry: the add tile first, then editable images. */
export function InspirationImagesEditGrid({
  images,
  categories,
}: {
  images: InspirationImage[];
  categories: string[];
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const full = images.length >= INSPIRATION_IMAGE_LIMITS.maxImages;

  return (
    <>
      <Masonry
        items={[
          {
            key: "add",
            heightRatio: 3 / 4,
            node: (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                disabled={full}
                className="group flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-card/40 p-4 text-center transition-[border-color,background-color] duration-300 ease-out hover:border-primary/70 hover:bg-primary/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:scale-110">
                  <ImagePlusIcon className="size-5" />
                </span>
                <span className="grid gap-0.5">
                  <span className="font-heading text-sm font-semibold text-foreground">
                    Add image
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {full
                      ? `The board is full (${INSPIRATION_IMAGE_LIMITS.maxImages})`
                      : "Optimized to WebP on upload"}
                  </span>
                </span>
              </button>
            ),
          },
          ...images.map((image, index) => ({
            key: image.id,
            heightRatio: tileHeightRatio(image),
            node: (
              <InspirationImageTile
                image={image}
                priority={index < 2}
                actions={
                  <InspirationImageActions
                    image={image}
                    categories={categories}
                  />
                }
              />
            ),
          })),
        ]}
      />
      <InspirationImageFormDialog
        key={createOpen ? `open-${images.length}` : "closed"}
        open={createOpen}
        onOpenChange={setCreateOpen}
        categories={categories}
      />
    </>
  );
}
