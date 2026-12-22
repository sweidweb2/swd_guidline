import type { ReactNode } from "react";
import Link from "next/link";

import {
  SpoilerGroup,
  SpoilerText,
  SpoilerToggle,
} from "@/components/ui/spoiler";

import { formatAmount } from "@/constants/pricings";
import { pricingPath } from "@/constants/routes";
import type { MyPricing } from "@/types/my-pricing";

const updatedFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Total ÷ hourly rate, rounded to one decimal ("100" or "12.5"). */
function hoursFor(total: number, hourPrice: number) {
  return (Math.round((total / hourPrice) * 10) / 10).toLocaleString("en-US");
}

/** Small quote sheet drawn in the card's image area. */
function QuoteSheet({ pricing }: { pricing: MyPricing }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex items-start justify-center overflow-hidden bg-muted pt-[8%]"
    >
      <div className="w-[70%] rounded-t-[4px] bg-white px-[7%] pt-[7%] pb-[10%] text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.2)] transition-transform duration-500 ease-out group-hover:-translate-y-1 [mask-image:linear-gradient(to_bottom,black_88%,transparent)]">
        <div className="flex items-center justify-between">
          <span className="text-[0.55rem] font-semibold tracking-[0.2em] text-[color:var(--brand-green)]">
            QUOTE
          </span>
          <span className="h-1.5 w-8 rounded-full bg-[#e5e7eb]" />
        </div>
        <p className="mt-2 line-clamp-1 text-[0.7rem] font-semibold">
          {pricing.projectName}
        </p>
        <div className="mt-2.5 grid gap-1.5">
          <span className="h-1.5 w-full rounded-full bg-[#eef0f3]" />
          <span className="h-1.5 w-5/6 rounded-full bg-[#eef0f3]" />
          <span className="h-1.5 w-2/3 rounded-full bg-[#eef0f3]" />
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-[#d1d5db] pt-2">
          <span className="text-[0.55rem] font-medium tracking-wide text-[#6b7280] uppercase">
            Total
          </span>
          <SpoilerText
            interactive={false}
            mask="$88,888"
            className="truncate pl-2 text-[0.8rem] font-bold tabular-nums"
          >
            {formatAmount(pricing.totalAmount)}
          </SpoilerText>
        </div>
      </div>
    </div>
  );
}

/** Pricing card: a quote illustration, the project and its total. */
export function PricingCard({
  pricing,
  actions,
}: {
  pricing: MyPricing;
  actions?: ReactNode;
}) {
  return (
    <SpoilerGroup>
      <article className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card p-2.5 pb-4 transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-foreground/20">
        <div className="relative aspect-[16/11] overflow-hidden rounded-lg">
          {pricing.coverUrl ? (
            // Private bucket: a short-lived signed URL, already optimized on
            // upload, so a plain <img> (no image optimizer caching it).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pricing.coverUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <QuoteSheet pricing={pricing} />
          )}
          {actions ? (
            <div className="absolute top-2 right-2 z-10">{actions}</div>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col px-2.5 pt-4">
          <h2 className="line-clamp-2 font-heading text-lg leading-snug font-semibold break-words text-foreground">
            {/* Stretched link: the whole card opens the details page. */}
            <Link
              href={pricingPath(pricing.id)}
              className="rounded-sm after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
            >
              {pricing.projectName}
            </Link>
          </h2>
          {pricing.freelanceProject ? (
            <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground break-words">
              {pricing.freelanceProject.name} ·{" "}
              {pricing.freelanceProject.clientName}
            </p>
          ) : actions ? (
            <p className="mt-0.5 text-sm text-amber-700 dark:text-amber-300">
              Not connected to a project
            </p>
          ) : null}
          {/* Prices start hidden on every visit; click a price or the eye. */}
          <div className="mt-1 flex items-center gap-1.5">
            <SpoilerText
              mask="$88,888.88"
              label="Total hidden"
              className="text-2xl font-semibold tracking-tight text-foreground tabular-nums"
            >
              {formatAmount(pricing.totalAmount)}
            </SpoilerText>
            <SpoilerToggle what="prices" />
          </div>
          {pricing.hourPrice !== null ? (
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              <SpoilerText
                mask={`$88.88 / hour${pricing.hourPrice > 0 ? " · ≈ 888 hours" : ""}`}
                label="Hourly rate hidden"
              >
                {formatAmount(pricing.hourPrice)} / hour
                {pricing.hourPrice > 0 ? (
                  <span>
                    {" "}
                    · ≈ {hoursFor(pricing.totalAmount, pricing.hourPrice)} hours
                  </span>
                ) : null}
              </SpoilerText>
            </p>
          ) : null}
          <p className="mt-auto pt-4 text-xs text-muted-foreground">
            {pricing.fileCount > 0
              ? `${pricing.fileCount} ${pricing.fileCount === 1 ? "file" : "files"} · `
              : ""}
            Updated {updatedFormat.format(new Date(pricing.updatedAt))}
          </p>
        </div>
      </article>
    </SpoilerGroup>
  );
}
