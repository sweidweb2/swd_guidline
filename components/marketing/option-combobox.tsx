"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";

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

export type ComboboxOption = { value: string; label: string };

type OptionComboboxProps = {
  options: readonly ComboboxOption[];
  /** Selected option value; `""` means nothing / all. */
  value: string;
  onChange: (value: string) => void;
  /** Trigger text when `value` is `""`. */
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  /** Filter mode: adds an item for `""` with this label plus a clear button. */
  allLabel?: string;
  clearLabel?: string;
  /** Extra action-style item shown first, above the options (e.g. "Other (create new)"). */
  extraOption?: ComboboxOption & { icon: ReactNode };
  groupHeading?: string;
  id?: string;
  "aria-label"?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Needed when rendered inside a Dialog so the list stays scrollable. */
  modal?: boolean;
  align?: "start" | "center";
};

function stopAnd(action: () => void) {
  return (event: React.SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    action();
  };
}

/** Searchable single-select built on Popover + Command. */
export function OptionCombobox({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  allLabel,
  clearLabel = "Clear selection",
  extraOption,
  groupHeading,
  id,
  "aria-label": ariaLabel,
  disabled = false,
  invalid = false,
  modal = false,
  align = "center",
}: OptionComboboxProps) {
  const [open, setOpen] = useState(false);

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
  };
  const clear = stopAnd(() => onChange(""));

  const selectedLabel =
    [...options, ...(extraOption ? [extraOption] : [])].find(
      (option) => option.value === value,
    )?.label ??
    (value || placeholder);

  const items = allLabel
    ? [{ value: "", label: allLabel }, ...options]
    : options;

  return (
    <Popover modal={modal} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          aria-invalid={invalid}
          disabled={disabled}
          className={cn(
            "h-9 w-full min-h-11 justify-between font-normal sm:min-h-9",
            !value && "text-muted-foreground",
          )}
        >
          <span className="truncate">{selectedLabel}</span>
          <span className="flex shrink-0 items-center gap-1">
            {allLabel && value ? (
              <span
                role="button"
                tabIndex={0}
                aria-label={clearLabel}
                className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                onClick={clear}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") clear(event);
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
        align={align}
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {extraOption ? (
              <>
                <CommandGroup>
                  <CommandItem
                    value={extraOption.label}
                    data-checked={value === extraOption.value}
                    onSelect={() => select(extraOption.value)}
                  >
                    {extraOption.icon}
                    {extraOption.label}
                  </CommandItem>
                </CommandGroup>
                {items.length > 0 ? <CommandSeparator /> : null}
              </>
            ) : null}
            {items.length > 0 ? (
              <CommandGroup heading={groupHeading}>
                {items.map((option) => (
                  <CommandItem
                    key={option.value || "__all__"}
                    value={option.label}
                    data-checked={value === option.value}
                    onSelect={() => select(option.value)}
                  >
                    <CheckIcon
                      className={cn(
                        "size-4",
                        value === option.value ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
