"use client";

import { OptionCombobox } from "@/components/marketing/option-combobox";
import {
  INSPIRATION_LINK_KIND_LABELS,
  INSPIRATION_LINK_KINDS,
  type InspirationLinkKindFilter,
} from "@/lib/inspiration-link-kind";
import { cn } from "@/lib/utils";

const LINK_KIND_OPTIONS = INSPIRATION_LINK_KINDS.map((kind) => ({
  value: kind,
  label: INSPIRATION_LINK_KIND_LABELS[kind],
}));

type LinkKindFilterProps = {
  value: InspirationLinkKindFilter;
  onChange: (value: InspirationLinkKindFilter) => void;
  className?: string;
  id?: string;
};

export function LinkKindFilter({
  value,
  onChange,
  className,
  id,
}: LinkKindFilterProps) {
  return (
    <div className={cn("w-full", className)}>
      <OptionCombobox
        id={id}
        aria-label="Filter by link type"
        options={LINK_KIND_OPTIONS}
        value={value}
        onChange={(next) => onChange(next as InspirationLinkKindFilter)}
        placeholder="All link types"
        allLabel="All link types"
        clearLabel="Clear link type filter"
        searchPlaceholder="Type to filter link types…"
        emptyText="No link type found."
      />
    </div>
  );
}
