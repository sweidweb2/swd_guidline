import type { ReactNode } from "react";
import Image from "next/image";
import { GlobeIcon } from "lucide-react";
import { siGithub } from "simple-icons";

import type { Project } from "@/types/project";

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
      fill="currentColor"
    >
      <path d={siGithub.path} />
    </svg>
  );
}

/** Portfolio card: image, name, description and optional links. */
export function ProjectCard({
  project,
  actions,
  order,
}: {
  project: Project;
  actions?: ReactNode;
  /** Shown as a "#n" badge (edit mode). */
  order?: number;
}) {
  return (
    <article className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card/80 p-2.5 pb-4 transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_16px_32px_-20px_rgba(18,18,18,0.3)] dark:border-white/[0.08] dark:bg-[#1a1a1a]">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted">
        {project.imageUrl ? (
          <Image
            src={project.imageUrl}
            alt={`${project.name} preview`}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden
            className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--primary)_35%,transparent),transparent_60%),linear-gradient(135deg,var(--muted),var(--background))]"
          >
            <span className="font-heading text-4xl font-semibold tracking-tight text-foreground/70">
              {initialsOf(project.name)}
            </span>
          </div>
        )}
        {order !== undefined ? (
          <span
            title="Display order"
            className="absolute top-2 left-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-background/90 px-2 text-xs font-semibold text-foreground tabular-nums shadow-sm backdrop-blur"
          >
            <span className="sr-only">Display order </span>#{order}
          </span>
        ) : null}
        {actions ? (
          <div className="absolute top-2 right-2 z-10">{actions}</div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-2.5 pt-4">
        <h3 className="line-clamp-2 font-heading text-base leading-snug font-semibold text-foreground">
          {project.name}
        </h3>
        {project.description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
            {project.description}
          </p>
        ) : null}

        {project.githubUrl || project.websiteUrl ? (
          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            {project.websiteUrl ? (
              <a
                href={project.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
              >
                <GlobeIcon className="size-4" />
                Website
              </a>
            ) : null}
            {project.githubUrl ? (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9"
              >
                <GithubMark className="size-4" />
                GitHub
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
