"use client";

import { memo } from "react";
import Link from "next/link";
import {
  CalendarIcon,
  ExternalLinkIcon,
  GitBranchIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import {
  StatusBadge,
  TimingBadge,
  TypeBadge,
} from "@/components/freelance-projects/project-badges";
import { freelanceProjectPath } from "@/constants/routes";
import { formatDate, projectTiming } from "@/lib/freelance-projects/dates";
import type { FreelanceProject } from "@/types/freelance-project";

export type FreelanceProjectCardHandlers = {
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

const ICON_BUTTON =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-8";

/** One project: status, name (the whole card opens its details page), client, dates, links. */
export const FreelanceProjectCard = memo(function FreelanceProjectCard({
  project,
  today,
  editable,
  handlers,
}: {
  project: FreelanceProject;
  today: string;
  editable: boolean;
  handlers: FreelanceProjectCardHandlers;
}) {
  const { id, name } = project;
  const timing = projectTiming(project, today);

  return (
    <li className="relative flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs transition-[box-shadow,border-color] hover:border-foreground/20 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap gap-1.5">
          <StatusBadge status={project.status} />
          <TypeBadge type={project.type} />
        </div>
        {editable ? (
          <div className="relative z-10 -mt-1.5 -mr-1.5 flex shrink-0">
            <button
              type="button"
              onClick={() => handlers.onEdit(id)}
              aria-label={`Edit ${name}`}
              title="Edit"
              className={ICON_BUTTON}
            >
              <PencilIcon className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handlers.onDelete(id)}
              aria-label={`Delete ${name}`}
              title="Delete"
              className={`${ICON_BUTTON} hover:bg-destructive/10 hover:text-destructive`}
            >
              <Trash2Icon className="size-3.5" />
            </button>
          </div>
        ) : null}
      </div>

      <div className="min-w-0">
        <h2 className="font-heading text-base leading-snug font-semibold">
          {/* Stretched link: the whole card opens the details page. */}
          <Link
            href={freelanceProjectPath(id)}
            className="rounded-sm text-foreground [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {name}
          </Link>
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {project.clientName}
          {project.niche ? ` · ${project.niche}` : ""}
        </p>
        {project.description ? (
          <p className="mt-2 line-clamp-2 text-sm text-foreground/80 [overflow-wrap:anywhere]">
            {project.description}
          </p>
        ) : null}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <CalendarIcon aria-hidden className="size-3.5" />
          <span className="sr-only">Dates: </span>
          {formatDate(project.startDate)}
          {project.deadline ? ` → ${formatDate(project.deadline)}` : ""}
        </span>
        <TimingBadge timing={timing} />
        {project.repoUrl || project.liveUrl ? (
          <span className="relative z-10 ml-auto flex items-center gap-0.5">
            {project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name}: repository (opens in a new tab)`}
                title="Repository"
                className={ICON_BUTTON}
              >
                <GitBranchIcon className="size-3.5" />
              </a>
            ) : null}
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name}: live site (opens in a new tab)`}
                title="Live site"
                className={ICON_BUTTON}
              >
                <ExternalLinkIcon className="size-3.5" />
              </a>
            ) : null}
          </span>
        ) : null}
      </div>
    </li>
  );
});
