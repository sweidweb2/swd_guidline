import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModeSwitch } from "@/components/content/mode-switch";
import { CvEditor } from "@/components/cv/cv-editor";
import { CvExportMenu } from "@/components/cv/cv-export-menu";
import { CvPages } from "@/components/cv/cv-pages";
import { BackLink } from "@/components/content/back-link";
import { cvPath, publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { getCv } from "@/data/cv";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import { cvIdSchema } from "@/validations/cv";

async function loadCv(cvId: string) {
  // Malformed ids are a 404, not a database error.
  if (!cvIdSchema.safeParse(cvId).success) return null;
  return getCv(cvId);
}

export async function generateMetadata(
  props: PageProps<"/cv/[cvId]">,
): Promise<Metadata> {
  const { cvId } = await props.params;
  const cv = await loadCv(cvId);
  if (!cv) return { title: "CV not found" };
  return buildMarketingMetadata({
    path: cvPath(cv.id),
    title: `${cv.name} — CV`,
    description: cv.jobTitle ? `${cv.name}, ${cv.jobTitle}` : `${cv.name}'s CV`,
  });
}

export default async function CvDetailsPage(props: PageProps<"/cv/[cvId]">) {
  const { cvId } = await props.params;
  const [user, cv] = await Promise.all([getCurrentPortalUser(), loadCv(cvId)]);
  if (!cv) notFound();

  // Only the CV's owner gets edit mode.
  const isOwner = Boolean(user) && user?.id === cv.userId;
  const view = <CvPages cv={cv} actions={<CvExportMenu cv={cv} />} />;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      {isOwner ? (
        <ModeSwitch
          back={{ href: publicPath("cv"), label: "My CV" }}
          edit={<CvEditor cv={cv} />}
          preview={view}
        />
      ) : (
        <>
          <BackLink href={publicPath("cv")}>My CV</BackLink>
          <div className="mt-6">{view}</div>
        </>
      )}
    </main>
  );
}
