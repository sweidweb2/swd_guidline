import { notFound } from "next/navigation";

import { updateScopeDefinition } from "@/actions/scope-definition";
import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import { OverviewSection } from "@/components/content/overview-section";
import { PageDetailsForm } from "@/components/content/page-details-form";
import { StepLabel } from "@/components/content/step-label";
import { ROUTES } from "@/constants/routes";
import { DOC_LIMITS } from "@/constants/scope-definition";
import { getAuthUser } from "@/data/auth";
import {
  getScopeDefinition,
  getScopeDefinitionDocCovers,
} from "@/data/scope-definition";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

import { SCOPE_DEFINITION_ACCENT } from "./config";
import { AddDocBarButton } from "./add-doc-bar-button";
import { AddDocDialog } from "./add-doc-dialog";
import { DocsGrid, DocsHeading } from "./docs-grid";

export const metadata = buildMarketingMetadata({
  path: ROUTES.scopeDefinition,
  title: "Scope definition",
  description:
    "Step 2 of the project lifecycle: lock deliverables, boundaries, and success criteria.",
});

export default async function ScopeDefinitionPage() {
  const [user, content, docs] = await Promise.all([
    getAuthUser(),
    getScopeDefinition(),
    getScopeDefinitionDocCovers(),
  ]);

  if (!content) notFound();

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);
  const html = content.description ? sanitizeRichText(content.description) : "";

  const view = (
    <div className="mt-6">
      <OverviewSection
        step={2}
        accent={SCOPE_DEFINITION_ACCENT}
        name={content.name}
        html={html}
      />
      {docs.length > 0 ? (
        <section aria-labelledby="docs-heading" className="mt-10 sm:mt-12">
          <DocsHeading id="docs-heading" count={docs.length} />
          <DocsGrid docs={docs} />
        </section>
      ) : null}
    </div>
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      {isAdmin ? null : (
        <BackLink href={`${ROUTES.home}#lifecycle-heading`}>
          Project lifecycle
        </BackLink>
      )}

      {isAdmin ? (
        <ModeSwitch
          back={{
            href: `${ROUTES.home}#lifecycle-heading`,
            label: "Project lifecycle",
          }}
          editActions={<AddDocBarButton />}
          edit={
            <div className="mt-6">
              <StepLabel step={2} accent={SCOPE_DEFINITION_ACCENT} />
              <PageDetailsForm
                saveInBar
                initial={content}
                action={updateScopeDefinition}
                idPrefix="scope-definition"
              />
              <section aria-labelledby="docs-editor-heading" className="mt-12">
                <DocsHeading id="docs-editor-heading" count={docs.length}>
                  <AddDocDialog disabled={docs.length >= DOC_LIMITS.maxDocs} />
                </DocsHeading>
                {docs.length > 0 ? (
                  <DocsGrid docs={docs} cta="Open to edit" />
                ) : (
                  <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    No documents yet. Add the first one.
                  </p>
                )}
                {docs.length >= DOC_LIMITS.maxDocs ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    You&apos;ve reached the maximum of {DOC_LIMITS.maxDocs}{" "}
                    documents.
                  </p>
                ) : null}
              </section>
            </div>
          }
          preview={view}
        />
      ) : (
        view
      )}
    </main>
  );
}
