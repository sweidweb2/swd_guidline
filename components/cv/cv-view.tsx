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

/** Personal details: name, job title and contacts, each row centered. */
export function CvHeader({ cv, actions }: { cv: Cv; actions?: ReactNode }) {
  const contacts = cvContactItems(cv);
  return (
    <header>
      {actions ? (
        <div className="mb-6 flex flex-wrap justify-end gap-2">{actions}</div>
      ) : null}
      <div className="flex flex-col items-center gap-2 border-b-2 border-primary pb-6 text-center">
        <h1 className="w-full font-heading text-3xl font-semibold tracking-tight text-balance break-words text-foreground sm:text-4xl">
          {cv.name}
        </h1>
        {cv.jobTitle ? (
          <p className="w-full text-lg text-balance break-words text-muted-foreground">
            {cv.jobTitle}
          </p>
        ) : null}
        {contacts.length > 0 ? (
          <ul className="mt-2 flex w-full flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-foreground/80">
            {contacts.map((c) => {
              const Icon = ICONS[c.kind];
              const inner = (
                <>
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="break-all">{c.label}</span>
                </>
              );
              return (
                <li key={c.kind} className="max-w-full">
                  {c.href ? (
                    <a
                      href={c.href}
                      {...(c.kind === "linkedin"
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8"
                    >
                      {inner}
                    </a>
                  ) : (
                    <span className="inline-flex min-h-11 max-w-full items-center gap-2 sm:min-h-8">
                      {inner}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </header>
  );
}

/** Section title with a full-width rule under it (actions on the right). */
export function CvSectionHeading({
  id,
  children,
  actions,
}: {
  id?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div>
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2
          id={id}
          className="min-w-0 text-sm font-semibold tracking-[0.12em] break-words text-foreground uppercase"
        >
          {children}
        </h2>
        {actions ? <div className="flex shrink-0 gap-1">{actions}</div> : null}
      </div>
      <hr className="mt-2 border-t border-border" />
    </div>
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
              <CvSectionHeading id={`cv-section-${section.id}`}>
                {section.name}
              </CvSectionHeading>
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
