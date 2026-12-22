import { ModeSwitch } from "@/components/content/mode-switch";
import { DocumentsBoard } from "@/components/documents/documents-board";
import { MediaPageHeader } from "@/components/media/media-page-header";
import { StorageUsageStat } from "@/components/media/storage-usage-stat";
import { publicPath } from "@/constants/routes";
import { getDocumentCategories, getDocuments } from "@/data/documents";
import { getStorageUsage } from "@/data/storage";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("media/documents"),
  title: "Documents",
  description: "Uploaded documents, organized by category.",
});

const BACK = { href: publicPath("media"), label: "Media" };

export default async function DocumentsPage() {
  const [documents, storage] = await Promise.all([
    getDocuments(),
    getStorageUsage(),
  ]);
  const categories = getDocumentCategories(documents);

  const header = (
    <MediaPageHeader
      title="Documents"
      count={documents.length}
      noun={["document", "documents"]}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        back={BACK}
        editActions={storage ? <StorageUsageStat usage={storage} /> : null}
        edit={
          <div className="mt-6">
            {header}
            <DocumentsBoard
              documents={documents}
              categories={categories}
              editable
            />
          </div>
        }
        preview={
          <>
            {header}
            <DocumentsBoard documents={documents} categories={categories} />
          </>
        }
      />
    </main>
  );
}
