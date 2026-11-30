import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import { ROUTES, scopeDefinitionDocPath } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { getScopeDefinitionDoc } from "@/data/scope-definition";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import { docIdParamSchema } from "@/validations/scope-definition";

import { DocForm } from "./doc-form";
import { DocView } from "./doc-view";

async function loadDoc(docId: string) {
  // Malformed ids are a 404, not a database error.
  if (!docIdParamSchema.safeParse(docId).success) return null;
  return getScopeDefinitionDoc(docId);
}

export async function generateMetadata(
  props: PageProps<"/scope-definition/[docId]">,
): Promise<Metadata> {
  const { docId } = await props.params;
  const doc = await loadDoc(docId);
  if (!doc) return { title: "Document not found" };
  return buildMarketingMetadata({
    path: scopeDefinitionDocPath(doc.id),
    title: doc.name,
    description: doc.coverDescription || `${doc.name} — Scope definition`,
  });
}

export default async function ScopeDefinitionDocPage(
  props: PageProps<"/scope-definition/[docId]">,
) {
  const { docId } = await props.params;
  const [user, doc] = await Promise.all([getAuthUser(), loadDoc(docId)]);
  if (!doc) notFound();

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);

  const view = (
    <DocView
      name={doc.name}
      descriptionHtml={doc.description ? sanitizeRichText(doc.description) : ""}
      bodyHtml={doc.body ? sanitizeRichText(doc.body) : ""}
    />
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      {isAdmin ? (
        <ModeSwitch
          back={{ href: ROUTES.scopeDefinition, label: "Scope definition" }}
          edit={<DocForm doc={doc} />}
          preview={view}
        />
      ) : (
        <>
          <BackLink href={ROUTES.scopeDefinition}>Scope definition</BackLink>
          {view}
        </>
      )}
    </main>
  );
}
