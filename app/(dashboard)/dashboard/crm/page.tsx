import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, HandCoinsIcon } from "lucide-react";

import { PageBreadcrumbs } from "@/components/dashboard/page-breadcrumbs";
import { CRM_DATABASES } from "@/constants/crm";
import { ROUTES } from "@/constants/routes";
import { countStartupInvestors } from "@/data/startup-investors";

export const metadata: Metadata = { title: "CRM" };

const ICONS = { "startup-investors": HandCoinsIcon } as const;

/** CRM home: one card per database. */
export default async function CrmPage() {
  const counts: Record<string, number> = {
    "startup-investors": await countStartupInvestors(),
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <PageBreadcrumbs
          items={[
            { label: "Portal", href: ROUTES.dashboard },
            { label: "CRM" },
          ]}
        />
        <div>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
            CRM
          </h2>
          <p className="text-sm text-muted-foreground">
            Your contact databases. Open one to add, edit and filter rows.
          </p>
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CRM_DATABASES.map((db) => {
          const Icon = ICONS[db.slug];
          const count = counts[db.slug] ?? 0;
          return (
            <li key={db.slug}>
              <Link
                href={db.href}
                className="group flex h-full flex-col gap-4 rounded-xl border bg-card p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground tabular-nums">
                    {count} {count === 1 ? "row" : "rows"}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold tracking-tight">{db.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {db.description}
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-[color:var(--link)]">
                  Open
                  <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
