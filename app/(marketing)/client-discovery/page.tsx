import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import {
  getClientDiscovery,
  getClientDiscoveryPhases,
} from "@/data/client-discovery";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { cn } from "@/lib/utils";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

import {
  ClientDiscoveryForm,
  PAGE_DETAILS_SECTION_ID,
} from "./client-discovery-form";
import {
  ClientDiscoveryView,
  outlineOffset,
  PAGE_GRID,
} from "./client-discovery-view";
import { OutlineMobile, OutlineSidebar } from "./outline-nav";
import { ModeSwitch } from "./mode-switch";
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
      <Link
        href={`${ROUTES.home}#lifecycle-heading`}
        className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8"
      >
        <ArrowLeftIcon className="size-4" />
        Project lifecycle
      </Link>

      {isAdmin ? (
        <ModeSwitch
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
                <StepLabel />
                <ClientDiscoveryForm initial={content} />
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

function StepLabel() {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#2f7d92] uppercase dark:text-[#84c6d8]">
      <span aria-hidden className="h-px w-5 rounded-full bg-[#4FA8C0]" />
      Step 01
    </p>
  );
}
