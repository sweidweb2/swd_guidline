"use client";

import type { ReactNode } from "react";
import {
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { cn } from "@/lib/utils";

/**
 * Character count of one text field ("120 / 4,000"). It watches only that
 * field, so typing re-renders this counter instead of the whole form.
 */
export function CharCount<T extends FieldValues>({
  control,
  name,
  max,
  className,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  max: number;
  className?: string;
}) {
  const value: unknown = useWatch({ control, name });
  const length = typeof value === "string" ? value.length : 0;
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        length > max ? "text-destructive" : "text-muted-foreground",
        className,
      )}
    >
      {length.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
    </span>
  );
}

/**
 * Renders `children(value)` from the live value of one field, so only this
 * part re-renders while the user types (e.g. a preview of the text).
 */
export function Watched<T extends FieldValues, N extends FieldPath<T>>({
  control,
  name,
  children,
}: {
  control: Control<T>;
  name: N;
  children: (value: T[N] | undefined) => ReactNode;
}) {
  const value = useWatch({ control, name }) as T[N] | undefined;
  return <>{children(value)}</>;
}
