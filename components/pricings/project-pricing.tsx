"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { CreatePricingCard } from "@/components/pricings/create-pricing-card";
import { PricingActions } from "@/components/pricings/pricing-actions";
import { PricingCard } from "@/components/pricings/pricing-card";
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

/**
 * A freelance project's pricing cards. With none yet, a placeholder card
 * opens the create form with this project already picked.
 */
export function ProjectPricing({
  project,
  pricings,
  projects,
  editable = false,
}: {
  project: FreelanceProjectOption;
  /** The pricings connected to `project`. */
  pricings: MyPricing[];
  /** Every project: editing a pricing can move it to another one. */
  projects: FreelanceProjectOption[];
  /** Shows each card's edit / delete menu. */
  editable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {pricings.length === 0 ? (
          <li className="flex">
            <CreatePricingCard
              onClick={() => setOpen(true)}
              hint="No pricing for this project yet"
            />
          </li>
        ) : (
          pricings.map((pricing) => (
            <li key={pricing.id} className="flex">
              <PricingCard
                pricing={pricing}
                actions={
                  editable ? (
                    <PricingActions pricing={pricing} projects={projects} />
                  ) : undefined
                }
              />
            </li>
          ))
        )}
      </ul>
      {open ? (
        <PricingFormDialog
          open={open}
          onOpenChange={setOpen}
          projects={[project]}
          initialProject={project}
        />
      ) : null}
    </>
  );
}
