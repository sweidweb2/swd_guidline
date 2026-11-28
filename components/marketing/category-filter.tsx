"use client";

import { useMemo, useState } from "react";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  const [open, setOpen] = useState(false);

  const label = useMemo(() => {
    if (!value) return "All categories";
    return value;
  }, [value]);

  return (
    <div className={cn("mx-auto w-full max-w-sm", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label="Filter by category"
            className={cn(
              "h-9 w-full min-h-11 justify-between font-normal sm:min-h-9",
              !value && "text-muted-foreground",
            )}
          >
            <span className="truncate">{label}</span>
            <span className="flex shrink-0 items-center gap-1">
              {value ? (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="Clear category filter"
                  className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onChange(ALL_CATEGORIES_VALUE);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      onChange(ALL_CATEGORIES_VALUE);
                    }
                  }}
                >
                  <XIcon className="size-3.5" />
                </span>
              ) : null}
              <ChevronsUpDownIcon className="size-4 opacity-50" />
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          align="center"
        >
          <Command>
            <CommandInput placeholder="Type to filter categories…" />
            <CommandList>
              <CommandEmpty>No category found.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="all categories"
                  data-checked={!value}
                  onSelect={() => {
                    onChange(ALL_CATEGORIES_VALUE);
                    setOpen(false);
                  }}
                >
                  <CheckIcon
                    className={cn(
                      "size-4",
                      !value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  All categories
                </CommandItem>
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
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
