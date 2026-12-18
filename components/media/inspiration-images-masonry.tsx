"use client";

import { useState } from "react";
import { ImagesIcon } from "lucide-react";

import {
  ALL_CATEGORIES,
  CategoryTabs,
  countByCategory,
} from "@/components/media/category-tabs";
import {
  InspirationImageTile,
  tileHeightRatio,
} from "@/components/media/inspiration-image-tile";
import { Masonry } from "@/components/media/masonry";
import type { InspirationImage } from "@/types/inspiration-image";

/** Visitor view of the inspirational images, filterable by category. */
export function InspirationImagesMasonry({
  images,
  categories,
}: {
  images: InspirationImage[];
  categories: string[];
}) {
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const active = categories.includes(category) ? category : ALL_CATEGORIES;
  const shown =
    active === ALL_CATEGORIES
      ? images
      : images.filter((image) => image.category.trim() === active);

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <ImagesIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">Images are coming soon</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {categories.length > 1 ? (
        <CategoryTabs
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
        items={shown.map((image, index) => ({
          key: image.id,
          heightRatio: tileHeightRatio(image),
          node: <InspirationImageTile image={image} priority={index < 3} />,
        }))}
      />
    </div>
  );
}
