import { notFound } from "next/navigation";

import { updateClientDiscovery } from "@/actions/client-discovery";
import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import {
  PAGE_DETAILS_SECTION_ID,
  PageDetailsForm,
} from "@/components/content/page-details-form";
import { StepLabel } from "@/components/content/step-label";
import { ROUTES } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import {
  getClientDiscovery,
  getClientDiscoveryPhases,
} from "@/data/client-discovery";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { cn } from "@/lib/utils";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

import { AddPhaseBarButton } from "./add-phase-button";
import {
  ClientDiscoveryView,
  outlineOffset,
  PAGE_GRID,
} from "./client-discovery-view";
import { CLIENT_DISCOVERY_ACCENT } from "./accent";
import { OPEN_SECTION_EVENT } from "./events";
import { OutlineMobile, OutlineSidebar } from "./outline-nav";
import { PhasesEditor } from "./phases-editor";

export const metadata = buildMarketingMetadata({
  path: ROUTES.clientDiscovery,
  title: "Client discovery",
  description:
    "Step 1 of the project lifecycle: listen, research, and map what the client actually needs.",
});

export default async function ClientDiscoveryPage() {
  const [user, content, phases] = await Promise.all([
    getAuthUser(),
    getClientDiscovery(),
    getClientDiscoveryPhases(),
  ]);

  if (!content) notFound();

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);

  const viewProps = {
    name: content.name,
    html: content.description ? sanitizeRichText(content.description) : "",
    phases: phases.map((phase) => ({
      sectionId: `phase-${phase.id}`,
      name: phase.name,
      orderNumber: phase.orderNumber,
      html: phase.description ? sanitizeRichText(phase.description) : "",
    })),
  };

  // Edit mode outline: page details + saved phases (new ones appear on save).
  const editOutline = [
    { id: PAGE_DETAILS_SECTION_ID, label: content.name },
    ...phases.map((phase) => ({
      id: `phase-editor-${phase.id}`,
      label: phase.name,
      number: phase.orderNumber,
    })),
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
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
          editActions={<AddPhaseBarButton />}
          edit={
            <div className={cn("mt-6", PAGE_GRID)}>
              <OutlineSidebar
                items={editOutline}
                offset={outlineOffset(true)}
                withModeBar
              />
              <div className="min-w-0">
                <OutlineMobile
                  items={editOutline}
                  offset={outlineOffset(true)}
                />
                <StepLabel step={1} accent={CLIENT_DISCOVERY_ACCENT} />
                <PageDetailsForm
                  initial={content}
                  action={updateClientDiscovery}
                  idPrefix="client-discovery"
                  openEvent={OPEN_SECTION_EVENT}
                />
                <PhasesEditor phases={phases} />
              </div>
            </div>
          }
          preview={<ClientDiscoveryView {...viewProps} withModeBar />}
        />
      ) : (
        <ClientDiscoveryView {...viewProps} />
      )}
    </main>
  );
}
