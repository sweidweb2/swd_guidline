"use client";

import { FieldError } from "@/components/forms/field-error";
import { CategoryCombobox } from "@/components/marketing/category-combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";

/** Category picker plus the "new category" input shown for "Other". */
export function DocumentCategoryFields({
  id,
  categories,
  value,
  onChange,
  customValue,
  onCustomChange,
  errors,
  disabled,
  placeholder = "e.g. Contracts",
}: {
  /** Prefix for the field ids. */
  id: string;
  categories: string[];
  value: string;
  onChange: (value: string) => void;
  customValue: string;
  onCustomChange: (value: string) => void;
  errors: { categoryKey?: string; customCategory?: string };
  disabled: boolean;
  /** Example shown in the new-category input. */
  placeholder?: string;
}) {
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-category`}>Category</Label>
        <CategoryCombobox
          id={`${id}-category`}
          categories={categories}
          value={value}
          onChange={onChange}
          disabled={disabled}
          invalid={Boolean(errors.categoryKey)}
        />
        <FieldError message={errors.categoryKey} />
      </div>
      {value === OTHER_CATEGORY_VALUE ? (
        <div className="grid gap-2">
          <Label htmlFor={`${id}-custom`}>New category</Label>
          <Input
            id={`${id}-custom`}
            dir="auto"
            autoComplete="off"
            maxLength={80}
            placeholder={placeholder}
            value={customValue}
            onChange={(e) => onCustomChange(e.target.value)}
            aria-invalid={Boolean(errors.customCategory)}
            disabled={disabled}
          />
          <FieldError message={errors.customCategory} />
        </div>
      ) : null}
    </>
  );
}
