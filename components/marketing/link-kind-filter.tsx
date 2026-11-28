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
import {
  ALL_LINK_KINDS_VALUE,
  INSPIRATION_LINK_KIND_LABELS,
  INSPIRATION_LINK_KINDS,
  type InspirationLinkKindFilter,
} from "@/lib/inspiration-link-kind";
import { cn } from "@/lib/utils";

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
  const [open, setOpen] = useState(false);

  const label = useMemo(() => {
    if (!value) return "All link types";
    return INSPIRATION_LINK_KIND_LABELS[value];
  }, [value]);

  return (
    <div className={cn("w-full", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label="Filter by link type"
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
                  aria-label="Clear link type filter"
                  className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onChange(ALL_LINK_KINDS_VALUE);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      onChange(ALL_LINK_KINDS_VALUE);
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
            <CommandInput placeholder="Type to filter link types…" />
            <CommandList>
              <CommandEmpty>No link type found.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="all link types"
                  data-checked={!value}
                  onSelect={() => {
                    onChange(ALL_LINK_KINDS_VALUE);
                    setOpen(false);
                  }}
                >
                  <CheckIcon
                    className={cn(
                      "size-4",
                      !value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  All link types
                </CommandItem>
                {INSPIRATION_LINK_KINDS.map((kind) => (
                  <CommandItem
                    key={kind}
                    value={INSPIRATION_LINK_KIND_LABELS[kind]}
                    data-checked={value === kind}
                    onSelect={() => {
                      onChange(kind);
                      setOpen(false);
                    }}
                  >
                    <CheckIcon
                      className={cn(
                        "size-4",
                        value === kind ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {INSPIRATION_LINK_KIND_LABELS[kind]}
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
