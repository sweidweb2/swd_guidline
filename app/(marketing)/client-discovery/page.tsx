import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, PencilLineIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { getClientDiscovery } from "@/data/client-discovery";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

import { ClientDiscoveryForm } from "./client-discovery-form";

export const metadata = buildMarketingMetadata({
  path: ROUTES.clientDiscovery,
  title: "Client discovery",
  description:
    "Step 1 of the project lifecycle: listen, research, and map what the client actually needs.",
});

export default async function ClientDiscoveryPage() {
  const [user, content] = await Promise.all([
    getAuthUser(),
    getClientDiscovery(),
  ]);

  if (!content) notFound();

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <Link
        href={`${ROUTES.home}#lifecycle-heading`}
        className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-8"
      >
        <ArrowLeftIcon className="size-4" />
        Project lifecycle
      </Link>

      <p className="mt-6 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#2f7d92] uppercase dark:text-[#84c6d8]">
        <span aria-hidden className="h-px w-5 rounded-full bg-[#4FA8C0]" />
        Step 01
        {isAdmin ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[0.7rem] tracking-normal text-foreground normal-case">
            <PencilLineIcon className="size-3.5" />
            Editing
          </span>
        ) : null}
      </p>

      {isAdmin ? (
        <ClientDiscoveryForm initial={content} />
      ) : (
        <article className="mt-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl">
            {content.name}
          </h1>
          {content.description ? (
            <div
              className="rich-text mt-6 text-muted-foreground sm:text-[1.05rem]"
              dangerouslySetInnerHTML={{
                __html: sanitizeRichText(content.description),
              }}
            />
          ) : null}
        </article>
      )}
    </main>
  );
}
