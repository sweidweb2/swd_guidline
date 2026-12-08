import type { ReactNode } from "react";
import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { LinkedInIcon } from "@/components/brand/linkedin-icon";

import { cvContactItems, type CvContactItem } from "@/lib/cv/export";
import type { Cv } from "@/types/cv";

const ICONS: Record<
  CvContactItem["kind"],
  React.ComponentType<{ className?: string }>
> = {
  email: MailIcon,
  phone: PhoneIcon,
  address: MapPinIcon,
  linkedin: LinkedInIcon,
};

/** Personal details block (name, job title, contact links). */
export function CvHeader({ cv, actions }: { cv: Cv; actions?: ReactNode }) {
  const contacts = cvContactItems(cv);
  return (
    <header className="border-b-2 border-primary pb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
            {cv.name}
          </h1>
          {cv.jobTitle ? (
            <p className="mt-2 text-lg text-muted-foreground">{cv.jobTitle}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
      {contacts.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
          {contacts.map((c) => {
            const Icon = ICONS[c.kind];
            const inner = (
              <>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="break-all">{c.label}</span>
              </>
            );
            return (
              <li key={c.kind}>
                {c.href ? (
                  <a
                    href={c.href}
                    {...(c.kind === "linkedin"
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="inline-flex min-h-11 items-center gap-2 rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-0"
                  >
                    {inner}
                  </a>
                ) : (
                  <span className="inline-flex min-h-11 items-center gap-2 sm:min-h-0">
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </header>
  );
}

export function CvSectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-sm font-semibold tracking-[0.12em] text-foreground uppercase">
      <span
        aria-hidden
        className="mr-2 inline-block h-px w-5 bg-primary align-middle"
      />
      {children}
    </h2>
  );
}

/** Read-only CV (preview mode and visitors). */
export function CvView({ cv, actions }: { cv: Cv; actions?: ReactNode }) {
  return (
    <article>
      <CvHeader cv={cv} actions={actions} />
      {cv.sections.length > 0 ? (
        <div className="mt-8 grid gap-9">
          {cv.sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`cv-section-${section.id}`}
            >
              <div id={`cv-section-${section.id}`}>
                <CvSectionHeading>{section.name}</CvSectionHeading>
              </div>
              {section.body ? (
                <div
                  className="rich-text mt-3 text-foreground"
                  dangerouslySetInnerHTML={{ __html: section.body }}
                />
              ) : null}
            </section>
          ))}
        </div>
      ) : (
        <p className="mt-8 text-muted-foreground italic">
          This CV has no sections yet.
        </p>
      )}
    </article>
  );
}
