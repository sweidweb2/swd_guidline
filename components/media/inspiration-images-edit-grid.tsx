"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ImagePlusIcon } from "lucide-react";

import {
  ALL_CATEGORIES,
  CategoryTabs,
  countByCategory,
} from "@/components/media/category-tabs";
import { InspirationImageActions } from "@/components/media/inspiration-image-actions";
import {
  InspirationImageTile,
  tileHeightRatio,
} from "@/components/media/inspiration-image-tile";
import { Masonry } from "@/components/media/masonry";
import { INSPIRATION_IMAGE_LIMITS } from "@/constants/inspiration-images";
import type { InspirationImage } from "@/types/inspiration-image";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const InspirationImageFormDialog = dynamic(
  () =>
    import("@/components/media/inspiration-image-form-dialog").then(
      (m) => m.InspirationImageFormDialog,
    ),
  { loading: () => null },
);

/** Edit-mode masonry: the add tile first, then editable images. */
export function InspirationImagesEditGrid({
  images,
  categories,
}: {
  images: InspirationImage[];
  categories: string[];
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const full = images.length >= INSPIRATION_IMAGE_LIMITS.maxImages;
  // A category can disappear after an edit/delete: fall back to All.
  const active = categories.includes(category) ? category : ALL_CATEGORIES;
  const shown =
    active === ALL_CATEGORIES
      ? images
      : images.filter((image) => image.category.trim() === active);

  return (
    <>
      {categories.length > 1 ? (
        <CategoryTabs
          className="mb-5"
          categories={categories}
          counts={countByCategory(images)}
          total={images.length}
          value={active}
          onChange={setCategory}
        />
      ) : null}
      <Masonry
        resetKey={active}
        itemLabel="images"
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
                    Add images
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
          ...shown.map((image, index) => ({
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
      {createOpen ? (
        <InspirationImageFormDialog
          key={`open-${images.length}`}
          open={createOpen}
          onOpenChange={setCreateOpen}
          categories={categories}
          remaining={INSPIRATION_IMAGE_LIMITS.maxImages - images.length}
        />
      ) : null}
    </>
  );
}
