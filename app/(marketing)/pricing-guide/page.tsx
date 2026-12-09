import { notFound } from "next/navigation";

import { updatePricing } from "@/actions/pricing";
import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import { OverviewSection } from "@/components/content/overview-section";
import { PageDetailsForm } from "@/components/content/page-details-form";
import { StepLabel } from "@/components/content/step-label";
import { ROUTES } from "@/constants/routes";
import { getAuthUser } from "@/data/auth";
import { getPricing } from "@/data/pricing";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

/** Lifecycle step 03 accent (matches the home card). */
const PRICING_ACCENT = "#3FA876";

export const metadata = buildMarketingMetadata({
  path: ROUTES.pricingGuide,
  title: "Pricing",
  description:
    "Step 3 of the project lifecycle: price the work with clear packages and assumptions.",
});

export default async function PricingPage() {
  const [user, content] = await Promise.all([getAuthUser(), getPricing()]);
  if (!content) notFound();

  // Portal accounts are invite-only — treat signed-in users as admins.
  const isAdmin = Boolean(user);
  const html = content.body ? sanitizeRichText(content.body) : "";
  const back = {
    href: `${ROUTES.home}#lifecycle-heading`,
    label: "Project lifecycle",
  };

  const view = (
    <div className="mt-6">
      <OverviewSection
        step={3}
        accent={PRICING_ACCENT}
        name={content.name}
        html={html}
      />
    </div>
  );

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      {isAdmin ? (
        <ModeSwitch
          back={back}
          edit={
            <div className="mt-6">
              <StepLabel step={3} accent={PRICING_ACCENT} />
              <PageDetailsForm
                saveInBar
                initial={{ name: content.name, description: content.body }}
                action={updatePricing}
                idPrefix="pricing"
                textLabel="Body"
                allowTables
              />
            </div>
          }
          preview={view}
        />
      ) : (
        <>
          <BackLink href={back.href}>{back.label}</BackLink>
          {view}
        </>
      )}
    </main>
  );
}
