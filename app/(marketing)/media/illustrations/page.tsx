import { ModeSwitch } from "@/components/content/mode-switch";
import { IllustrationsEditGrid } from "@/components/media/illustrations-edit-grid";
import { IllustrationsGrid } from "@/components/media/illustrations-grid";
import { MediaPageHeader } from "@/components/media/media-page-header";
import { publicPath } from "@/constants/routes";
import { getIllustrations } from "@/data/illustrations";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("media/illustrations"),
  title: "Illustrations",
  description: "Illustrations you can view and copy as SVG.",
});

const BACK = { href: publicPath("media"), label: "Media" };

export default async function IllustrationsPage() {
  const illustrations = await getIllustrations();

  const header = (
    <MediaPageHeader
      title="Illustrations"
      count={illustrations.length}
      noun={["illustration", "illustrations"]}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        back={BACK}
        edit={
          <div className="mt-6">
            {header}
            <IllustrationsEditGrid illustrations={illustrations} />
          </div>
        }
        preview={
          <>
            {header}
            <IllustrationsGrid illustrations={illustrations} />
          </>
        }
      />
    </main>
  );
}
