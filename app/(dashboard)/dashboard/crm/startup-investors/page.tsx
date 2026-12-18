import { Suspense } from "react";
import type { Metadata } from "next";

import { CrmPagination } from "@/components/crm/crm-pagination";
import { StartupInvestorAddRow } from "@/components/crm/startup-investor-add-row";
import { StartupInvestorFilters } from "@/components/crm/startup-investor-filters";
import { StartupInvestorsTable } from "@/components/crm/startup-investors-table";
import { PageBreadcrumbs } from "@/components/dashboard/page-breadcrumbs";
import { STARTUP_INVESTOR_LIMITS } from "@/constants/crm";
import { ROUTES } from "@/constants/routes";
import {
  getReferralPlatforms,
  listStartupInvestors,
} from "@/data/startup-investors";
import { startupInvestorFiltersSchema } from "@/validations/startup-investor";

export const metadata: Metadata = { title: "Startup investors — CRM" };

/**
 * CRM → Startup investors: add rows inline at the top, then browse them in a
 * paginated table with search and a platform filter (all in the URL).
 */
export default async function StartupInvestorsPage(
  props: PageProps<"/dashboard/crm/startup-investors">,
) {
  const raw = await props.searchParams;
  const one = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  const filters = startupInvestorFiltersSchema.parse({
    q: one(raw.q),
    platform: one(raw.platform),
    page: one(raw.page),
  });

  const [data, platforms] = await Promise.all([
    listStartupInvestors(filters),
    getReferralPlatforms(),
  ]);
  const filtered = Boolean(filters.q || filters.platform);
  const atLimit = data.totalAll >= STARTUP_INVESTOR_LIMITS.maxRows;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <PageBreadcrumbs
          items={[
            { label: "Portal", href: ROUTES.dashboard },
            { label: "CRM", href: ROUTES.crm },
            { label: "Startup investors" },
          ]}
        />
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
              Startup investors
            </h2>
            <p className="text-sm text-muted-foreground">
              Add investors in the row below; search and filter the table.
            </p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {data.totalAll} / {STARTUP_INVESTOR_LIMITS.maxRows} rows
          </p>
        </div>
      </div>

      <StartupInvestorAddRow platforms={platforms} atLimit={atLimit} />

      {/* useSearchParams in the filters needs a Suspense boundary. */}
      <Suspense fallback={<div className="h-9" />}>
        <StartupInvestorFilters platforms={platforms} />
      </Suspense>

      <StartupInvestorsTable data={data} filtered={filtered} />

      <CrmPagination
        basePath={ROUTES.crmStartupInvestors}
        params={{ q: filters.q, platform: filters.platform }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        noun={["investor", "investors"]}
      />
    </div>
  );
}
