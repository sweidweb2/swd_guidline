"use client";

import { PlusIcon } from "lucide-react";

import { OptionCombobox } from "@/components/marketing/option-combobox";
import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";

const OTHER_OPTION = {
  value: OTHER_CATEGORY_VALUE,
  label: "Other (create new)",
  icon: <PlusIcon className="size-4" />,
};

type CategoryComboboxProps = {
  categories: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
};

/** Category picker for the create form: existing categories or "Other". */
export function CategoryCombobox({
  categories,
  ...props
}: CategoryComboboxProps) {
  return (
    <OptionCombobox
      {...props}
      modal
      align="start"
      options={categories.map((category) => ({
        value: category,
        label: category,
      }))}
      extraOption={OTHER_OPTION}
      groupHeading="Existing"
      placeholder="Select category…"
      searchPlaceholder="Search categories…"
      emptyText="No category found."
    />
  );
}
