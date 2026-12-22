"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { CreatePricingCard } from "@/components/pricings/create-pricing-card";
import { PricingActions } from "@/components/pricings/pricing-actions";
import { PricingCard } from "@/components/pricings/pricing-card";
import { PRICING_LIMITS } from "@/constants/pricings";
import type { FreelanceProjectOption } from "@/types/freelance-project";
import type { MyPricing } from "@/types/my-pricing";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const PricingFormDialog = dynamic(
  () =>
    import("@/components/pricings/pricing-form-dialog").then(
      (m) => m.PricingFormDialog,
    ),
  { loading: () => null },
);

/** Edit-mode grid: the create placeholder first, then editable cards. */
export function PricingsEditGrid({
  pricings,
  projects,
}: {
  pricings: MyPricing[];
  /** Freelance projects for the form's project select. */
  projects: FreelanceProjectOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li className="flex">
          <CreatePricingCard
            onClick={() => setOpen(true)}
            disabled={pricings.length >= PRICING_LIMITS.maxPricings}
          />
        </li>
        {pricings.map((pricing) => (
          <li key={pricing.id} className="flex">
            <PricingCard
              pricing={pricing}
              actions={<PricingActions pricing={pricing} projects={projects} />}
            />
          </li>
        ))}
      </ul>
      {open ? (
        <PricingFormDialog
          open={open}
          onOpenChange={setOpen}
          projects={projects}
        />
      ) : null}
    </>
  );
}
