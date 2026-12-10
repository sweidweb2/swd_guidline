import { ModeSwitch } from "@/components/content/mode-switch";
import { IllustrationsEditGrid } from "@/components/media/illustrations-edit-grid";
import { IllustrationsGrid } from "@/components/media/illustrations-grid";
import { publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { getIllustrations } from "@/data/illustrations";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("media"),
  title: "Media",
  description: "Illustrations you can view and copy as SVG.",
});

function MediaHeader() {
  return (
    <header className="mb-6 sm:mb-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Media
      </h1>
    </header>
  );
}

function GroupTitle({ count }: { count: number }) {
  return (
    <h2 className="mb-3 flex items-baseline gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase sm:mb-4">
      Illustrations
      <span className="tabular-nums">({count})</span>
    </h2>
  );
}

export default async function MediaPage() {
  const [user, illustrations] = await Promise.all([
    getCurrentPortalUser(),
    getIllustrations(),
  ]);

  const preview = (
    <>
      <MediaHeader />
      <section>
        <GroupTitle count={illustrations.length} />
        <IllustrationsGrid illustrations={illustrations} />
      </section>
    </>
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {user?.isAdmin ? (
        <ModeSwitch
          edit={
            <div className="mt-6">
              <MediaHeader />
              <section>
                <GroupTitle count={illustrations.length} />
                <IllustrationsEditGrid illustrations={illustrations} />
              </section>
            </div>
          }
          preview={preview}
        />
      ) : (
        preview
      )}
    </main>
  );
}
