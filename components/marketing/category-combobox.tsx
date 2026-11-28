"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { OTHER_CATEGORY_VALUE } from "@/validations/inspiration";

type CategoryComboboxProps = {
  categories: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
};

export function CategoryCombobox({
  categories,
  value,
  onChange,
  disabled = false,
  invalid = false,
  id,
}: CategoryComboboxProps) {
  const [open, setOpen] = useState(false);

  const label = useMemo(() => {
    if (!value) return "Select category…";
    if (value === OTHER_CATEGORY_VALUE) return "Other (create new)";
    return value;
  }, [value]);

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          disabled={disabled}
          className={cn(
            "h-9 w-full min-h-11 justify-between font-normal sm:min-h-9",
            !value && "text-muted-foreground",
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search categories…" />
          <CommandList>
            <CommandEmpty>No category found.</CommandEmpty>
            {categories.length > 0 ? (
              <CommandGroup heading="Existing">
                {categories.map((category) => (
                  <CommandItem
                    key={category}
                    value={category}
                    data-checked={value === category}
                    onSelect={() => {
                      onChange(category);
                      setOpen(false);
                    }}
                  >
                    <CheckIcon
                      className={cn(
                        "size-4",
                        value === category ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {category}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            <CommandSeparator />
            <CommandGroup>
              <CommandItem
                value="other create new category"
                data-checked={value === OTHER_CATEGORY_VALUE}
                onSelect={() => {
                  onChange(OTHER_CATEGORY_VALUE);
                  setOpen(false);
                }}
              >
                <PlusIcon className="size-4" />
                Other (create new)
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
