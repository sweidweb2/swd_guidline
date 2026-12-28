import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModeSwitch } from "@/components/content/mode-switch";
import { FreelanceProjectDetails } from "@/components/freelance-projects/freelance-project-details";
import {
  StatusBadge,
  TimingBadge,
  TypeBadge,
} from "@/components/freelance-projects/project-badges";
import { ProjectPricing } from "@/components/pricings/project-pricing";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import {
  getFreelanceProject,
  getFreelanceProjectOptions,
} from "@/data/freelance-projects";
import { getPricings } from "@/data/pricings";
import { projectTiming, todayIso } from "@/lib/freelance-projects/dates";
import type {
  FreelanceProject,
  FreelanceProjectOption,
} from "@/types/freelance-project";
import type { MyPricing } from "@/types/my-pricing";
import { freelanceProjectIdSchema } from "@/validations/freelance-project";

// Private page: never indexed.
const PRIVATE = { robots: { index: false, follow: false } } as const;

async function loadProject(projectId: string) {
  // Malformed ids are a 404, not a database error.
  if (!freelanceProjectIdSchema.safeParse(projectId).success) return null;
  const userId = await getSessionUserId();
  if (!userId) return null;
  const project = await getFreelanceProject(projectId);
  return project ? { project, userId } : null;
}

export async function generateMetadata(
  props: PageProps<"/projects/[projectId]">,
): Promise<Metadata> {
  const { projectId } = await props.params;
  const found = await loadProject(projectId);
  return {
    ...PRIVATE,
    title: found ? `${found.project.name} — Project` : "Project not found",
  };
}

function ProjectView({
  project,
  pricings,
  projects,
  editable,
}: {
  project: FreelanceProject;
  pricings: MyPricing[];
  projects: FreelanceProjectOption[];
  editable?: boolean;
}) {
  return (
    <div className="mt-6">
      <header className="mb-8">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Project
        </p>
        <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight [overflow-wrap:anywhere] text-foreground sm:text-4xl">
          {project.name}
        </h1>
        <p className="mt-2 text-sm [overflow-wrap:anywhere] text-muted-foreground sm:text-base">
          {project.clientName}
          {project.niche ? ` · ${project.niche}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <StatusBadge status={project.status} />
          <TypeBadge type={project.type} />
          <TimingBadge timing={projectTiming(project, todayIso())} />
        </div>
      </header>

      {/* Wide screens: pricing on the left, details fill the rest. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <section aria-label="Pricing">
          <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
            Pricing
          </h2>
          <ProjectPricing
            project={{
              id: project.id,
              name: project.name,
              clientName: project.clientName,
            }}
            pricings={pricings}
            projects={projects}
            editable={editable}
          />
        </section>

        <section aria-label="Details">
          <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">
            Details
          </h2>
          <FreelanceProjectDetails project={project} />
        </section>
      </div>
    </div>
  );
}

export default async function ProjectDetailsPage(
  props: PageProps<"/projects/[projectId]">,
) {
  const { projectId } = await props.params;
  const found = await loadProject(projectId);
  if (!found) notFound();
  const { project, userId } = found;
  const [pricings, projects] = await Promise.all([
    getPricings(userId, project.id),
    getFreelanceProjectOptions(),
  ]);
  const view = { project, pricings, projects };

  return (
    <main className="flex w-full flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        back={{ href: publicPath("projects"), label: "Projects" }}
        edit={<ProjectView {...view} editable />}
        preview={<ProjectView {...view} />}
      />
    </main>
  );
}
