import type { Metadata } from "next";
import { LockIcon } from "lucide-react";

import { BackLink } from "@/components/content/back-link";
import { ModeSwitch } from "@/components/content/mode-switch";
import { StandardsTree } from "@/components/standards/standards-tree";
import { publicPath } from "@/constants/routes";
import { getCurrentPortalUser } from "@/data/auth";
import { getStandards } from "@/data/standards";

export const metadata: Metadata = {
  title: "Pricing standards",
  // Internal reference page.
  robots: { index: false, follow: false },
};

function StandardsHeading({ count }: { count?: number }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Pricing standards
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        {count
          ? `${count} ${count === 1 ? "standard" : "standards"} — typical hours by project type and platform.`
          : "Typical prices by project type and platform."}
      </p>
    </header>
  );
}

export default async function StandardsPage() {
  const user = await getCurrentPortalUser();
  // Standards are admin-managed (writes are admin-only in RLS and actions).
  const isAdmin = Boolean(user?.isAdmin);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      {isAdmin ? (
        <AdminView />
      ) : (
        <>
          <BackLink href={publicPath("pricings")}>Pricings</BackLink>
          <div className="mt-6">
            <StandardsHeading />
          </div>
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <LockIcon className="size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">
              Pricing standards are private
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Only admins can view and manage them.
            </p>
          </div>
        </>
      )}
    </main>
  );
}

async function AdminView() {
  const standards = await getStandards();
  return (
    <ModeSwitch
      back={{ href: publicPath("pricings"), label: "Pricings" }}
      edit={
        <div className="mt-6">
          <StandardsHeading count={standards.length} />
          <StandardsTree standards={standards} editable />
        </div>
      }
      preview={
        <>
          <StandardsHeading count={standards.length} />
          <StandardsTree standards={standards} />
        </>
      }
    />
  );
}
