"use client";

import { OptionCombobox } from "@/components/marketing/option-combobox";
import { cn } from "@/lib/utils";

export const ALL_CATEGORIES_VALUE = "";

type CategoryFilterProps = {
  categories: string[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
};

export function CategoryFilter({
  categories,
  value,
  onChange,
  className,
  id,
}: CategoryFilterProps) {
  return (
    <div className={cn("mx-auto w-full max-w-sm", className)}>
      <OptionCombobox
        id={id}
        aria-label="Filter by category"
        options={categories.map((category) => ({
          value: category,
          label: category,
        }))}
        value={value}
        onChange={onChange}
        placeholder="All categories"
        allLabel="All categories"
        clearLabel="Clear category filter"
        searchPlaceholder="Type to filter categories…"
        emptyText="No category found."
      />
    </div>
  );
}
