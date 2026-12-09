"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SaveIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Element in the sticky edit bar where page actions (e.g. Save) render. */
export const BarSlotContext = createContext<HTMLElement | null>(null);

/** Renders children into the sticky edit bar (inline when there is none). */
export function BarPortal({ children }: { children: ReactNode }) {
  const slot = useContext(BarSlotContext);
  return slot ? createPortal(<>{children}</>, slot) : <>{children}</>;
}

/**
 * Save button for a page whose inputs share one Save. Lives in the sticky
 * bar; `form` ties it to the form by id, so it submits from anywhere.
 */
export function BarSaveButton({
  formId,
  pending,
  dirty,
  label = "Save",
}: {
  formId: string;
  pending: boolean;
  dirty: boolean;
  label?: string;
}) {
  return (
    <BarPortal>
      {dirty && !pending ? (
        <span className="hidden text-xs font-medium text-amber-700 lg:inline dark:text-amber-300">
          Unsaved changes
        </span>
      ) : null}
      <Button
        type="submit"
        form={formId}
        loading={pending}
        disabled={!dirty}
        className={cn("min-h-11 px-4 sm:min-h-9 sm:px-5")}
      >
        {pending ? null : <SaveIcon />}
        {pending ? "Saving…" : label}
      </Button>
    </BarPortal>
  );
}
