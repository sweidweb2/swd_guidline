import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModeSwitch } from "@/components/content/mode-switch";
import { PricingFileUploader } from "@/components/pricing-files/pricing-file-uploader";
import { PricingFilesList } from "@/components/pricing-files/pricing-files-list";
import {
  SpoilerGroup,
  SpoilerText,
  SpoilerToggle,
} from "@/components/ui/spoiler";
import { PRICING_FILE_LIMITS } from "@/constants/pricing-files";
import { formatBytes } from "@/lib/format-bytes";
import { formatAmount } from "@/constants/pricings";
import { publicPath } from "@/constants/routes";
import { getSessionUserId } from "@/data/auth";
import { getPricing, getPricingFiles } from "@/data/pricings";
import type { MyPricing } from "@/types/my-pricing";
import type { PricingFile } from "@/types/pricing-file";
import { pricingIdSchema } from "@/validations/my-pricing";

// Private page: never indexed.
const PRIVATE = { robots: { index: false, follow: false } } as const;

async function loadPricing(pricingId: string) {
  // Malformed ids are a 404, not a database error.
  if (!pricingIdSchema.safeParse(pricingId).success) return null;
  // Signed out → nothing to show. Otherwise only the user's own pricing.
  const userId = await getSessionUserId();
  if (!userId) return null;
  const pricing = await getPricing(pricingId, userId);
  return pricing ? { pricing, userId } : null;
}

export async function generateMetadata(
  props: PageProps<"/pricings/[pricingId]">,
): Promise<Metadata> {
  const { pricingId } = await props.params;
  const found = await loadPricing(pricingId);
  return {
    ...PRIVATE,
    title: found
      ? `${found.pricing.projectName} — Pricing`
      : "Pricing not found",
  };
}

function PricingHeader({
  pricing,
  files,
}: {
  pricing: MyPricing;
  files: PricingFile[];
}) {
  const bytes = files.reduce((sum, f) => sum + f.size, 0);
  return (
    <header className="mb-6">
      <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        Pricing
      </p>
      <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight break-words text-foreground sm:text-4xl">
        {pricing.projectName}
      </h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground tabular-nums sm:text-base">
        <SpoilerGroup>
          <SpoilerText
            mask={
              pricing.hourPrice !== null
                ? "$88,888.88 · $88.88 / hour"
                : "$88,888.88"
            }
            label="Prices hidden"
          >
            {formatAmount(pricing.totalAmount)}
            {pricing.hourPrice !== null
              ? ` · ${formatAmount(pricing.hourPrice)} / hour`
              : ""}
          </SpoilerText>
          <SpoilerToggle what="prices" className="-my-1" />
        </SpoilerGroup>
      </p>
      <div className="mt-8 flex items-baseline justify-between gap-3 border-b pb-3">
        <h2 className="font-heading text-lg font-semibold text-foreground">
          Files
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {files.length}/{PRICING_FILE_LIMITS.maxFiles}
          {files.length > 0 ? ` · ${formatBytes(bytes)}` : ""}
        </span>
      </div>
    </header>
  );
}

export default async function PricingDetailsPage(
  props: PageProps<"/pricings/[pricingId]">,
) {
  const { pricingId } = await props.params;
  const found = await loadPricing(pricingId);
  if (!found) notFound();
  const { pricing, userId } = found;
  const files = await getPricingFiles(pricing.id, userId);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <ModeSwitch
        back={{ href: publicPath("pricings"), label: "Pricings" }}
        edit={
          <div className="mt-6">
            <PricingHeader pricing={pricing} files={files} />
            <div className="grid gap-5">
              <PricingFileUploader
                pricingId={pricing.id}
                fileCount={files.length}
              />
              <PricingFilesList files={files} editable />
            </div>
          </div>
        }
        preview={
          <div className="mt-6">
            <PricingHeader pricing={pricing} files={files} />
            <PricingFilesList files={files} />
          </div>
        }
      />
    </main>
  );
}
