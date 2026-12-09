"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { nanoid } from "nanoid";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  createPhase,
  deletePhase,
  updatePhase,
} from "@/actions/client-discovery-phases";
import { RichTextEditor } from "@/components/rich-text/rich-text-editor";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PHASE_LIMITS } from "@/constants/client-discovery";
import { cn } from "@/lib/utils";
import type { ClientDiscoveryPhase } from "@/types/client-discovery";
import {
  phaseFormSchema,
  type PhaseFormInput,
  type PhaseFormValues,
} from "@/validations/client-discovery-phase";

import { ADD_PHASE_EVENT, OPEN_SECTION_EVENT } from "./events";
import { PhaseNumber } from "./phase-number";

type Draft = { key: string; orderNumber: number };

export function PhasesEditor({ phases }: { phases: ClientDiscoveryPhase[] }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [open, setOpen] = useState<string[]>([]);
  // Newly added draft to bring into view once it has rendered.
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!scrollTarget) return;
    const frame = requestAnimationFrame(() => {
      const item = document.getElementById(`phase-editor-${scrollTarget}`);
      if (item) {
        const reduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        item.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "start",
        });
        document
          .getElementById(`phase-${scrollTarget}-name`)
          ?.focus({ preventScroll: true });
      }
      setScrollTarget(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [scrollTarget]);

  const total = phases.length + drafts.length;
  const atLimit = total >= PHASE_LIMITS.maxPhases;

  function addDraft() {
    if (atLimit) {
      toast.error(`You can have at most ${PHASE_LIMITS.maxPhases} phases`);
      return;
    }
    // First phase is 00; each new one follows the highest existing number.
    const highest = Math.max(
      PHASE_LIMITS.orderMin - 1,
      ...phases.map((p) => p.orderNumber),
      ...drafts.map((d) => d.orderNumber),
    );
    const draft = {
      key: `draft-${nanoid(8)}`,
      orderNumber: Math.min(highest + 1, PHASE_LIMITS.orderMax),
    };
    setDrafts((prev) => [...prev, draft]);
    setOpen((prev) => [...prev, draft.key]);
    setScrollTarget(draft.key);
  }

  // The sticky admin bar's "Add phase" and outline jumps arrive as events.
  const addDraftRef = useRef(addDraft);
  useEffect(() => {
    addDraftRef.current = addDraft;
  });
  useEffect(() => {
    const onAdd = () => addDraftRef.current();
    const onOpen = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      const prefix = "phase-editor-";
      if (!id?.startsWith(prefix)) return;
      const value = id.slice(prefix.length);
      setOpen((prev) => (prev.includes(value) ? prev : [...prev, value]));
    };
    window.addEventListener(ADD_PHASE_EVENT, onAdd);
    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => {
      window.removeEventListener(ADD_PHASE_EVENT, onAdd);
      window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
    };
  }, []);

  function removeDraft(key: string) {
    setDrafts((prev) => prev.filter((d) => d.key !== key));
    setOpen((prev) => prev.filter((k) => k !== key));
  }

  return (
    <section aria-labelledby="phases-editor-heading" className="mt-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="phases-editor-heading"
            className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            Phases
          </h2>
          <p className="text-sm text-muted-foreground">
            {phases.length} / {PHASE_LIMITS.maxPhases} · sorted by order number
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={addDraft}
          disabled={atLimit}
          className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        >
          <PlusIcon />
          Add phase
        </Button>
      </div>

      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No phases yet. Add the first one.
        </p>
      ) : (
        <Accordion
          type="multiple"
          value={open}
          onValueChange={setOpen}
          className="grid gap-3"
        >
          {phases.map((phase) => (
            <PhaseItem key={phase.id} value={phase.id} phase={phase} />
          ))}
          {drafts.map((draft) => (
            <PhaseItem
              key={draft.key}
              value={draft.key}
              draftOrder={draft.orderNumber}
              onDone={() => removeDraft(draft.key)}
            />
          ))}
        </Accordion>
      )}

      {atLimit ? (
        <p className="mt-3 text-sm text-muted-foreground">
          You&apos;ve reached the maximum of {PHASE_LIMITS.maxPhases} phases.
        </p>
      ) : null}
    </section>
  );
}

type PhaseItemProps = {
  value: string;
} & (
  | { phase: ClientDiscoveryPhase; draftOrder?: never; onDone?: never }
  | { phase?: never; draftOrder: number; onDone: () => void }
);

/**
 * One phase form. useForm lives outside AccordionContent so values survive
 * collapsing (RHF keeps unmounted field values).
 */
function PhaseItem({ value, phase, draftOrder, onDone }: PhaseItemProps) {
  const isDraft = !phase;
  const [pending, startTransition] = useTransition();
  // Separate flag so the spinner shows on Delete, not on Save.
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PhaseFormInput, unknown, PhaseFormValues>({
    resolver: zodResolver(phaseFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: phase?.name ?? "",
      orderNumber: phase?.orderNumber ?? draftOrder,
      description: phase?.description ?? "",
    },
  });

  const liveName = useWatch({ control, name: "name" });
  const liveOrder = useWatch({ control, name: "orderNumber" });
  const ids = {
    name: `phase-${value}-name`,
    order: `phase-${value}-order`,
    desc: `phase-${value}-desc-label`,
  };
  const hasErrors = Object.keys(errors).length > 0;

  function onSubmit(values: PhaseFormValues) {
    startTransition(async () => {
      const result = isDraft
        ? await createPhase(values)
        : await updatePhase({ ...values, id: phase.id });

      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success(isDraft ? "Phase added" : "Phase saved");
      if (isDraft) onDone();
      else reset({ ...values, description: result.description });
    });
  }

  function onDelete() {
    if (isDraft) {
      onDone();
      return;
    }
    setDeleting(true);
    startTransition(async () => {
      const result = await deletePhase({ id: phase.id });
      if (result.status === "success") toast.success("Phase deleted");
      else toast.error(result.message);
      setDeleting(false);
    });
  }

  return (
    <AccordionItem
      id={`phase-editor-${value}`}
      value={value}
      className={cn(
        "scroll-mt-36 overflow-hidden rounded-xl border bg-card/80 last:border-b dark:bg-[#1a1a1a]",
        hasErrors
          ? "border-destructive/60"
          : isDraft
            ? "border-dashed border-primary/60"
            : "border-border/80 dark:border-white/[0.08]",
      )}
    >
      <AccordionTrigger className="min-h-14 items-center gap-3 px-4 py-3 text-base hover:no-underline sm:px-5 [&>svg]:size-5">
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <PhaseNumber
            value={
              Number.isFinite(liveOrder) ? Number(liveOrder) : (draftOrder ?? 0)
            }
          />
          <span
            className={cn(
              "min-w-0 truncate font-semibold",
              liveName?.trim() ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {liveName?.trim() || "Untitled phase"}
          </span>
          {isDraft ? (
            <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-foreground">
              New
            </span>
          ) : isDirty ? (
            <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              Unsaved
            </span>
          ) : null}
        </span>
      </AccordionTrigger>

      <AccordionContent className="px-4 pb-5 sm:px-5">
        <form
          className="grid gap-5 pt-1"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[7rem_1fr]">
            <div className="grid content-start gap-2">
              <Label htmlFor={ids.order}>Order</Label>
              <Input
                id={ids.order}
                type="number"
                inputMode="numeric"
                min={PHASE_LIMITS.orderMin}
                max={PHASE_LIMITS.orderMax}
                step={1}
                disabled={pending}
                aria-invalid={Boolean(errors.orderNumber)}
                className="h-11 sm:h-9"
                {...register("orderNumber", { valueAsNumber: true })}
              />
            </div>
            <div className="grid content-start gap-2">
              <Label htmlFor={ids.name}>Name</Label>
              <Input
                id={ids.name}
                autoComplete="off"
                maxLength={PHASE_LIMITS.nameMax}
                placeholder="e.g. Kickoff call"
                disabled={pending}
                aria-invalid={Boolean(errors.name)}
                className="h-11 sm:h-9"
                {...register("name")}
              />
            </div>
          </div>
          {errors.orderNumber || errors.name ? (
            <div className="-mt-3 grid gap-1">
              {errors.orderNumber ? (
                <p className="text-sm text-destructive">
                  {errors.orderNumber.message}
                </p>
              ) : null}
              {errors.name ? (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label id={ids.desc}>Description</Label>
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={pending}
                  invalid={Boolean(errors.description)}
                  aria-labelledby={ids.desc}
                />
              )}
            />
            {errors.description ? (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {isDraft ? (
              <Button
                type="button"
                variant="ghost"
                onClick={onDelete}
                disabled={pending}
                className="min-h-11 w-full sm:min-h-9 sm:w-auto"
              >
                Cancel
              </Button>
            ) : (
              <DeletePhaseButton
                name={phase.name}
                disabled={pending}
                loading={deleting}
                onConfirm={onDelete}
              />
            )}
            <Button
              type="submit"
              loading={pending && !deleting}
              disabled={deleting || (!isDraft && !isDirty)}
              className="min-h-11 w-full sm:min-h-9 sm:w-auto sm:px-5"
            >
              {pending ? "Saving…" : isDraft ? "Add phase" : "Save phase"}
            </Button>
          </div>
        </form>
      </AccordionContent>
    </AccordionItem>
  );
}

function DeletePhaseButton({
  name,
  disabled,
  loading = false,
  onConfirm,
}: {
  name: string;
  disabled: boolean;
  loading?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          disabled={disabled}
          loading={loading}
          className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        >
          {loading ? null : <Trash2Icon />}
          {loading ? "Deleting…" : "Delete"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this phase?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{name}&rdquo; will be removed from the page. This can&apos;t
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
