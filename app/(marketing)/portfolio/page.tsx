import { FolderOpenIcon } from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { PortfolioEditGrid } from "@/components/portfolio/portfolio-grid";
import { ProjectCard } from "@/components/portfolio/project-card";
import { publicPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { getProjects } from "@/data/projects";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import type { Project } from "@/types/project";

export const metadata = buildMarketingMetadata({
  path: publicPath("portfolio"),
  title: "My portfolio",
  description: "Projects built with SWD Guideline.",
});

function PortfolioHeader({ count }: { count: number }) {
  return (
    <header className="mb-6 sm:mb-8">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        My portfolio
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count > 0
          ? `${count} ${count === 1 ? "project" : "projects"} I've designed and built.`
          : "Projects I've designed and built."}
      </p>
    </header>
  );
}

function PortfolioGrid({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <FolderOpenIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">Projects are coming soon</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Check back shortly to see the work.
        </p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id} className="flex">
          <ProjectCard project={project} />
        </li>
      ))}
    </ul>
  );
}

export default async function PortfolioPage() {
  const [user, projects] = await Promise.all([getAuthUser(), getProjects()]);

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {isAdmin ? (
        <ModeSwitch
          edit={
            <div className="mt-6">
              <PortfolioHeader count={projects.length} />
              <PortfolioEditGrid projects={projects} />
            </div>
          }
          preview={
            <>
              <PortfolioHeader count={projects.length} />
              <PortfolioGrid projects={projects} />
            </>
          }
        />
      ) : (
        <>
          <PortfolioHeader count={projects.length} />
          <PortfolioGrid projects={projects} />
        </>
      )}
    </main>
  );
}
