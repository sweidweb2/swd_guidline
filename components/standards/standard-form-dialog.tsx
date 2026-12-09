"use client";

import { useId, useMemo, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createStandard, updateStandard } from "@/actions/standards";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { STANDARD_LIMITS, STANDARD_PLATFORMS } from "@/constants/standards";
import {
  buildTree,
  depthOf,
  descendantIds,
  subtreeHeight,
} from "@/lib/standards/tree";
import type { Standard, StandardNode } from "@/types/standard";
import {
  standardFormSchema,
  type StandardFormInput,
  type StandardFormValues,
} from "@/validations/standard";

/** Radix Select can't use "" as a value. */
const TOP_LEVEL = "__top__";
const NO_PLATFORM = "__none__";

function flatten(nodes: StandardNode[]): StandardNode[] {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}

/** Create or edit a standard; `parentId` preselects a parent for "Add child". */
export function StandardFormDialog({
  open,
  onOpenChange,
  standards,
  standard,
  parentId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  standards: Standard[];
  standard?: Standard;
  parentId?: string | null;
}) {
  const editing = Boolean(standard);
  const ids = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const defaults: StandardFormInput = {
    name: standard?.name ?? "",
    platform: standard?.platform ?? "",
    hoursRange: standard?.hoursRange ?? "",
    note: standard?.note ?? "",
    parentId: standard ? (standard.parentId ?? "") : (parentId ?? ""),
  };

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StandardFormInput, unknown, StandardFormValues>({
    resolver: zodResolver(standardFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaults,
  });
  const note = useWatch({ control, name: "note" }) ?? "";

  // Parent choices: never itself or its own children, and never so deep
  // that the moved branch would exceed the level limit.
  const parentOptions = useMemo(() => {
    const blocked = standard
      ? new Set([standard.id, ...descendantIds(standards, standard.id)])
      : new Set<string>();
    const height = standard ? subtreeHeight(standards, standard.id) : 1;
    return flatten(buildTree(standards)).map((node) => ({
      node,
      disabled:
        blocked.has(node.id) ||
        depthOf(standards, node.id) + height > STANDARD_LIMITS.maxDepth,
    }));
  }, [standards, standard]);

  function onSubmit(values: StandardFormValues) {
    startTransition(async () => {
      const result = standard
        ? await updateStandard(standard.id, values)
        : await createStandard(values);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success(editing ? "Standard saved" : "Standard added");
      onOpenChange(false);
      router.refresh();
    });
  }

  const error = (message?: string) =>
    message ? <p className="text-sm text-destructive">{message}</p> : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) reset(defaults);
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit standard" : "Add standard"}
          </DialogTitle>
          <DialogDescription>
            Only the name is required. Nest standards up to{" "}
            {STANDARD_LIMITS.maxDepth} levels deep.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-name`}>
              Name
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-name`}
              autoComplete="off"
              maxLength={STANDARD_LIMITS.nameMax}
              placeholder="e.g. Landing page"
              aria-invalid={Boolean(errors.name)}
              disabled={pending}
              {...register("name")}
            />
            {error(errors.name?.message)}
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`${ids}-parent`}>Parent</Label>
            <Controller
              control={control}
              name="parentId"
              render={({ field }) => (
                <Select
                  value={field.value || TOP_LEVEL}
                  onValueChange={(v) =>
                    field.onChange(v === TOP_LEVEL ? "" : v)
                  }
                  disabled={pending}
                >
                  <SelectTrigger
                    id={`${ids}-parent`}
                    className="w-full"
                    aria-invalid={Boolean(errors.parentId)}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value={TOP_LEVEL}>None — top level</SelectItem>
                    {parentOptions.map(({ node, disabled }) => (
                      <SelectItem
                        key={node.id}
                        value={node.id}
                        disabled={disabled}
                      >
                        <span style={{ paddingLeft: (node.depth - 1) * 14 }}>
                          {node.depth > 1 ? "└ " : ""}
                          {node.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {error(errors.parentId?.message)}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor={`${ids}-platform`}>Platform</Label>
              <Controller
                control={control}
                name="platform"
                render={({ field }) => (
                  <Select
                    value={field.value || NO_PLATFORM}
                    onValueChange={(v) =>
                      field.onChange(v === NO_PLATFORM ? "" : v)
                    }
                    disabled={pending}
                  >
                    <SelectTrigger
                      id={`${ids}-platform`}
                      className="w-full"
                      aria-invalid={Boolean(errors.platform)}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_PLATFORM}>Not set</SelectItem>
                      {STANDARD_PLATFORMS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {error(errors.platform?.message)}
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${ids}-hours`}>Hours range</Label>
              <Input
                id={`${ids}-hours`}
                autoComplete="off"
                maxLength={STANDARD_LIMITS.hoursRangeMax}
                placeholder="e.g. 20 – 40 hours"
                aria-invalid={Boolean(errors.hoursRange)}
                disabled={pending}
                {...register("hoursRange")}
              />
              {error(errors.hoursRange?.message)}
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor={`${ids}-note`}>Note</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {note.length} / {STANDARD_LIMITS.noteMax}
              </span>
            </div>
            <Textarea
              id={`${ids}-note`}
              rows={3}
              maxLength={STANDARD_LIMITS.noteMax}
              placeholder="What's included, assumptions… (optional)"
              aria-invalid={Boolean(errors.note)}
              disabled={pending}
              {...register("note")}
            />
            {error(errors.note?.message)}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save standard" : "Add standard"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
