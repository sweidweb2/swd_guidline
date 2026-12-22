import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  FileTextIcon,
  ImagesIcon,
  ShapesIcon,
} from "lucide-react";

import { IllustrationPreview } from "@/components/media/illustration-preview";
import { FileIconTile } from "@/components/pricing-files/file-icon";
import { publicPath } from "@/constants/routes";
import { getMediaOverview } from "@/data/media";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import { cn } from "@/lib/utils";

export const metadata = buildMarketingMetadata({
  path: publicPath("media"),
  title: "Media",
  description: "Illustrations, inspirational images and documents.",
});

export default async function MediaPage() {
  const { illustrations, images, documents } = await getMediaOverview();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <header className="mb-6 sm:mb-8">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Media
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Visual assets and documents to reuse in projects.
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <li className="flex">
          <MediaGroupCard
            href={publicPath("media/illustrations")}
            title="Illustrations"
            description="SVG illustrations to preview and copy."
            icon={<ShapesIcon className="size-4" />}
            count={illustrations.count}
            noun={["illustration", "illustrations"]}
          >
            {illustrations.preview.map((item) => (
              <IllustrationPreview
                key={item.id}
                svg={item.svg}
                name={item.name}
                className="p-3"
              />
            ))}
          </MediaGroupCard>
        </li>
        <li className="flex">
          <MediaGroupCard
            href={publicPath("media/images")}
            title="Inspirational images"
            description="A masonry board of reference images."
            icon={<ImagesIcon className="size-4" />}
            count={images.count}
            noun={["image", "images"]}
          >
            {images.preview.map((item) => (
              <div
                key={item.id}
                className="relative aspect-square overflow-hidden rounded-lg bg-muted"
              >
                <Image
                  src={item.imageUrl}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 15vw, 30vw"
                  className="object-cover"
                />
              </div>
            ))}
          </MediaGroupCard>
        </li>
        <li className="flex">
          <MediaGroupCard
            href={publicPath("media/documents")}
            title="Documents"
            description="Files to keep at hand, by category."
            icon={<FileTextIcon className="size-4" />}
            count={documents.count}
            noun={["document", "documents"]}
          >
            {documents.preview.map((item) => (
              <div
                key={item.id}
                className="flex aspect-square min-w-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg bg-muted/60 p-2"
              >
                <FileIconTile name={item.name} />
                <span
                  dir="auto"
                  className="w-full truncate text-center text-[0.7rem] text-muted-foreground"
                >
                  {item.name}
                </span>
              </div>
            ))}
          </MediaGroupCard>
        </li>
      </ul>
    </main>
  );
}

function MediaGroupCard({
  href,
  title,
  description,
  icon,
  count,
  noun,
  children,
}: {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
  count: number;
  noun: [string, string];
  /** Up to three preview tiles. */
  children: ReactNode;
}) {
  const tiles = Array.isArray(children) ? children : [children];
  const empty = Math.max(0, 3 - tiles.filter(Boolean).length);

  return (
    <Link
      href={href}
      className={cn(
        "group flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5",
        "transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-foreground/20",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
      )}
    >
      <div className="grid grid-cols-3 gap-2" aria-hidden>
        {tiles}
        {Array.from({ length: empty }, (_, i) => (
          <div
            key={`empty-${i}`}
            className="aspect-square rounded-lg border border-dashed border-border bg-muted/40"
          />
        ))}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold tracking-tight text-foreground">
            <span className="text-primary">{icon}</span>
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <p className="mt-2 text-xs font-medium text-muted-foreground tabular-nums">
            {count} {count === 1 ? noun[0] : noun[1]}
          </p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
          <ArrowRightIcon className="size-4" />
        </span>
      </div>
    </Link>
  );
}
