import Link from "next/link";
import {
  ArrowRightIcon,
  ListTreeIcon,
  LockIcon,
  ReceiptTextIcon,
} from "lucide-react";

import { ModeSwitch } from "@/components/content/mode-switch";
import { PricingCard } from "@/components/pricings/pricing-card";
import { PricingsEditGrid } from "@/components/pricings/pricings-edit-grid";
import {
  SpoilerGroup,
  SpoilerText,
  SpoilerToggle,
} from "@/components/ui/spoiler";
import { formatAmount } from "@/constants/pricings";
import { publicPath, ROUTES } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getFreelanceProjectOptions } from "@/data/freelance-projects";
import { getPricings } from "@/data/pricings";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";
import type { MyPricing } from "@/types/my-pricing";

export const metadata = buildMarketingMetadata({
  path: publicPath("pricings"),
  title: "Pricings",
  description: "Project pricings and how pricing works.",
});

function PricingsHeading({
  pricings,
  showStandards = false,
}: {
  pricings?: MyPricing[];
  /** Signed-in users get a button to the pricing standards page. */
  showStandards?: boolean;
}) {
  const total = pricings?.reduce((sum, p) => sum + p.totalAmount, 0) ?? 0;
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Pricings
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground sm:text-base">
          {pricings && pricings.length > 0 ? (
            <SpoilerGroup>
              {pricings.length} {pricings.length === 1 ? "project" : "projects"}{" "}
              ·{" "}
              <SpoilerText
                mask="$888,888.88"
                label="Total hidden"
                className="tabular-nums"
              >
                {formatAmount(total)}
              </SpoilerText>{" "}
              in total
              <SpoilerToggle what="total" className="-my-1" />
            </SpoilerGroup>
          ) : (
            "Price quotes for each project."
          )}
        </p>
      </div>
      {showStandards ? (
        <Link
          href={ROUTES.standards}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-9 sm:self-auto"
        >
          <ListTreeIcon className="size-4" />
          Pricing standards
          <ArrowRightIcon className="size-4" />
        </Link>
      ) : null}
    </header>
  );
}

/** Call to action to the pricing guide page. */
function PricingGuideCta() {
  return (
    <Link
      href={ROUTES.pricingGuide}
      className="group mb-8 flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 transition-[border-color] duration-300 hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <span className="flex items-start gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <ReceiptTextIcon className="size-5" />
        </span>
        <span>
          <span className="block font-heading text-base font-semibold text-foreground">
            How I price projects
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Packages, what&apos;s included and how payments work.
          </span>
        </span>
      </span>
      <span className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors group-hover:bg-primary/90 sm:min-h-9 sm:self-auto">
        View pricing guide
        <ArrowRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function PricingsGrid({ pricings }: { pricings: MyPricing[] }) {
  if (pricings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
        <ReceiptTextIcon className="size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">No pricings yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Switch to Edit mode to add your first one.
        </p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {pricings.map((pricing) => (
        <li key={pricing.id} className="flex">
          <PricingCard pricing={pricing} />
        </li>
      ))}
    </ul>
  );
}

export default async function PricingsPage() {
  // The id from the session claims: the data query doesn't wait on a
  // profile lookup.
  const userId = await getSessionUserId();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {userId ? (
        <SignedIn userId={userId} />
      ) : (
        <>
          <PricingsHeading />
          <PricingGuideCta />
          {/* Pricings are private to their owner; visitors only get the guide. */}
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <LockIcon className="size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">
              Project pricings are private
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Each client receives their quote directly. See the pricing guide
              for how projects are priced.
            </p>
          </div>
        </>
      )}
    </main>
  );
}

/** Only the signed-in user's own pricings, in both Edit and Preview. */
async function SignedIn({ userId }: { userId: string }) {
  const [pricings, projects] = await Promise.all([
    getPricings(userId),
    getFreelanceProjectOptions(),
  ]);
  return (
    <ModeSwitch
      edit={
        <div className="mt-6">
          <PricingsHeading pricings={pricings} showStandards />
          <PricingGuideCta />
          <PricingsEditGrid pricings={pricings} projects={projects} />
        </div>
      }
      preview={
        <>
          <PricingsHeading pricings={pricings} showStandards />
          <PricingGuideCta />
          <PricingsGrid pricings={pricings} />
        </>
      }
    />
  );
}
