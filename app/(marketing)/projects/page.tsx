import { ModeSwitch } from "@/components/content/mode-switch";
import { FreelanceProjectsBoard } from "@/components/freelance-projects/freelance-projects-board";
import { publicPath } from "@/constants/routes";
import { getFreelanceProjects } from "@/data/freelance-projects";
import { todayIso } from "@/lib/freelance-projects/dates";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import type { FreelanceProject } from "@/types/freelance-project";

export const metadata = buildMarketingMetadata({
  path: publicPath("projects"),
  title: "Projects",
  description: "Freelance projects: clients, status, dates and links.",
});

function ProjectsHeading({ projects }: { projects: FreelanceProject[] }) {
  const active = projects.filter(
    (p) => p.status === "in_progress" || p.status === "on_hold",
  ).length;
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
        Projects
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {projects.length > 0
          ? `${projects.length} freelance ${projects.length === 1 ? "project" : "projects"} · ${active} active`
          : "Freelance projects: clients, status, dates and links."}
      </p>
    </header>
  );
}

export default async function ProjectsPage() {
  const projects = await getFreelanceProjects();
  // One "today" for server and client, so deadline badges match.
  const today = todayIso();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        edit={
          <div className="mt-6">
            <ProjectsHeading projects={projects} />
            <FreelanceProjectsBoard
              projects={projects}
              today={today}
              editable
            />
          </div>
        }
        preview={
          <>
            <ProjectsHeading projects={projects} />
            <FreelanceProjectsBoard projects={projects} today={today} />
          </>
        }
      />
    </main>
  );
}
