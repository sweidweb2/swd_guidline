import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import { InspirationImagesEditGrid } from "@/components/media/inspiration-images-edit-grid";
import { InspirationImagesMasonry } from "@/components/media/inspiration-images-masonry";
import { MediaPageHeader } from "@/components/media/media-page-header";
import { StorageUsageStat } from "@/components/media/storage-usage-stat";
import { publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import {
  getInspirationImageCategories,
  getInspirationImages,
} from "@/data/inspiration-images";
import { getStorageUsage } from "@/data/storage";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("media/images"),
  title: "Inspirational images",
  description: "A masonry board of reference images for design inspiration.",
});

const BACK = { href: publicPath("media"), label: "Media" };

export default async function InspirationImagesPage() {
  const [user, images] = await Promise.all([
    getCurrentPortalUser(),
    getInspirationImages(),
  ]);
  const storage = user?.isAdmin ? await getStorageUsage() : null;
  const categories = getInspirationImageCategories(images);

  const header = (
    <MediaPageHeader
      title="Inspirational images"
      count={images.length}
      noun={["image", "images"]}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {user?.isAdmin ? (
        <ModeSwitch
          back={BACK}
          editActions={storage ? <StorageUsageStat usage={storage} /> : null}
          edit={
            <div className="mt-6">
              {header}
              <InspirationImagesEditGrid
                images={images}
                categories={categories}
              />
            </div>
          }
          preview={
            <>
              {header}
              <InspirationImagesMasonry
                images={images}
                categories={categories}
              />
            </>
          }
        />
      ) : (
        <>
          <BackLink href={BACK.href}>{BACK.label}</BackLink>
          {header}
          <InspirationImagesMasonry images={images} categories={categories} />
        </>
      )}
    </main>
  );
}
