"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { CreateProjectCard } from "@/components/portfolio/create-project-card";
import { ProjectActions } from "@/components/portfolio/project-actions";
import { ProjectCard } from "@/components/portfolio/project-card";
import { PROJECT_LIMITS } from "@/constants/projects";
import type { Project } from "@/types/project";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const ProjectFormDialog = dynamic(
  () =>
    import("@/components/portfolio/project-form-dialog").then(
      (m) => m.ProjectFormDialog,
    ),
  { loading: () => null },
);

/** Edit-mode grid: the create placeholder first, then editable cards. */
export function PortfolioEditGrid({ projects }: { projects: Project[] }) {
  const [createOpen, setCreateOpen] = useState(false);
  const full = projects.length >= PROJECT_LIMITS.maxProjects;

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li className="flex">
          <CreateProjectCard
            onClick={() => setCreateOpen(true)}
            disabled={full}
          />
        </li>
        {projects.map((project) => (
          <li key={project.id} className="flex">
            <ProjectCard
              project={project}
              order={project.order}
              actions={
                <ProjectActions
                  project={project}
                  projectCount={projects.length}
                />
              }
            />
          </li>
        ))}
      </ul>
      {createOpen ? (
        <ProjectFormDialog
          key={`open-${projects.length}`}
          open={createOpen}
          onOpenChange={setCreateOpen}
          projectCount={projects.length}
        />
      ) : null}
    </>
  );
}
