import type { ReactNode } from "react";
import { ExternalLinkIcon } from "lucide-react";

import { formatDate } from "@/lib/freelance-projects/dates";
import type { FreelanceProject } from "@/types/freelance-project";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-xs font-medium text-muted-foreground sm:text-sm">
        {label}
      </dt>
      <dd className="text-sm text-foreground [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

function ExternalLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 text-link underline-offset-4 hover:underline"
    >
      <span className="[overflow-wrap:anywhere]">
        {href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
      </span>
      <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

const EMPTY = <span className="text-muted-foreground">—</span>;

/** Read-only details of one freelance project. */
export function FreelanceProjectDetails({
  project,
}: {
  project: FreelanceProject;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
      {project.description ? (
        <p className="mb-5 text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">
          {project.description}
        </p>
      ) : null}

      <dl className="grid gap-3">
        <Row label="Client">{project.clientName}</Row>
        <Row label="Client number">
          {project.clientNumber ? (
            <a
              href={`tel:${project.clientNumber.replace(/[^\d+]/g, "")}`}
              className="text-link tabular-nums underline-offset-4 hover:underline"
            >
              {project.clientNumber}
            </a>
          ) : (
            EMPTY
          )}
        </Row>
        <Row label="Niche">{project.niche ?? EMPTY}</Row>
        <Row label="Start date">{formatDate(project.startDate)}</Row>
        <Row label="Deadline">
          {project.deadline ? formatDate(project.deadline) : EMPTY}
        </Row>
        <Row label="Completed">
          {project.completedAt ? formatDate(project.completedAt) : EMPTY}
        </Row>
        <Row label="Repository">
          {project.repoUrl ? <ExternalLink href={project.repoUrl} /> : EMPTY}
        </Row>
        <Row label="Live site">
          {project.liveUrl ? <ExternalLink href={project.liveUrl} /> : EMPTY}
        </Row>
      </dl>

      {project.notes ? (
        <section className="mt-5 rounded-lg border bg-muted/30 p-3">
          <h3 className="mb-1 text-xs font-medium text-muted-foreground">
            Notes
          </h3>
          <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">
            {project.notes}
          </p>
        </section>
      ) : null}
    </div>
  );
}
