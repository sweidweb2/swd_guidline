import { FileTextIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { CvCard } from "@/components/cv/cv-card";
import { CvsEditGrid } from "@/components/cv/cvs-edit-grid";
import { publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { getCvs } from "@/data/cv";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import type { CvSummary } from "@/types/cv";

export const metadata = buildMarketingMetadata({
  path: publicPath("cv"),
  title: "My CV",
  description: "My experience, skills and education.",
});

function CvHeading({ count }: { count: number }) {
  return (
    <header className="mb-6 sm:mb-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        My CV
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count > 1
          ? `${count} versions of my CV — pick one to read or download.`
          : "Experience, skills and education."}
      </p>
    </header>
  );
}

function CvGrid({ cvs }: { cvs: CvSummary[] }) {
  if (cvs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <FileTextIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">My CV is coming soon</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Check back shortly.
        </p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cvs.map((cv) => (
        <li key={cv.id} className="flex">
          <CvCard cv={cv} />
        </li>
      ))}
    </ul>
  );
}

export default async function CvPage() {
  const user = await getCurrentPortalUser();
  // Signed-in users manage their own CVs; visitors see all published CVs.
  const cvs = await getCvs(user?.id);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {user ? (
        <ModeSwitch
          edit={
            <div className="mt-6">
              <CvHeading count={cvs.length} />
              <CvsEditGrid cvs={cvs} />
            </div>
          }
          preview={
            <>
              <CvHeading count={cvs.length} />
              <CvGrid cvs={cvs} />
            </>
          }
        />
      ) : (
        <>
          <CvHeading count={cvs.length} />
          <CvGrid cvs={cvs} />
        </>
      )}
    </main>
  );
}
