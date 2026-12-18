"use client";

import { useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "nextjs-toploader/app";
import { PlusIcon } from "lucide-react";
import { useForm, type FieldErrors } from "react-hook-form";

import { createStartupInvestor } from "@/actions/startup-investors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REFERRAL_PLATFORM_SUGGESTIONS,
  STARTUP_INVESTOR_LIMITS as L,
} from "@/constants/crm";
import { useActionToast } from "@/hooks/use-action-toast";
import { cn } from "@/lib/utils";
import {
  startupInvestorSchema,
  type StartupInvestorInput,
  type StartupInvestorValues,
} from "@/validations/startup-investor";

export const EMPTY_INVESTOR: StartupInvestorInput = {
  name: "",
  website: "",
  referralLink: "",
  referralPlatform: "",
  goal: "",
  note: "",
};

type Field = keyof StartupInvestorInput;

const FIELDS: {
  name: Field;
  label: string;
  placeholder: string;
  max: number;
  type?: string;
  required?: boolean;
}[] = [
  {
    name: "name",
    label: "Name",
    placeholder: "Acme Ventures",
    max: L.nameMax,
    required: true,
  },
  {
    name: "website",
    label: "Website",
    placeholder: "acme.vc",
    max: L.urlMax,
    type: "url",
  },
  {
    name: "referralLink",
    label: "Referral link",
    placeholder: "https://…",
    max: L.urlMax,
    type: "url",
  },
  {
    name: "referralPlatform",
    label: "Platform",
    placeholder: "LinkedIn",
    max: L.platformMax,
  },
  { name: "goal", label: "Goal", placeholder: "Seed intro", max: L.goalMax },
  { name: "note", label: "Note", placeholder: "Met at…", max: L.noteMax },
];

/**
 * Quick-add row at the top of the table: type straight into the inputs and
 * press Enter (or Add). Only the name is required; links get https:// when
 * typed bare. Errors show under the field that has them.
 */
export function StartupInvestorAddRow({
  platforms,
  atLimit,
}: {
  /** Platforms already used, suggested with the common ones. */
  platforms: string[];
  atLimit: boolean;
}) {
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<StartupInvestorInput, unknown, StartupInvestorValues>({
    resolver: zodResolver(startupInvestorSchema),
    defaultValues: EMPTY_INVESTOR,
  });

  const suggestions = [
    ...new Set([...platforms, ...REFERRAL_PLATFORM_SUGGESTIONS]),
  ];

  function onSubmit(values: StartupInvestorValues) {
    // The action re-validates; send the typed values.
    run(
      () =>
        createStartupInvestor({
          name: values.name,
          website: values.website ?? "",
          referralLink: values.referralLink ?? "",
          referralPlatform: values.referralPlatform ?? "",
          goal: values.goal ?? "",
          note: values.note ?? "",
        }),
      {
        success: `Added ${values.name}`,
        onSuccess: () => {
          reset(EMPTY_INVESTOR);
          requestAnimationFrame(() => setFocus("name"));
          router.refresh();
        },
      },
    );
  }

  function onInvalid(errs: FieldErrors<StartupInvestorInput>) {
    const first = FIELDS.find((f) => errs[f.name]);
    if (first) setFocus(first.name);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      aria-label="Add a startup investor"
      className="rounded-xl border bg-card p-3 sm:p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto] lg:items-start lg:gap-2">
        {FIELDS.map((field) => {
          const error = errors[field.name]?.message;

          return (
            <div key={field.name} className="grid min-w-0 gap-1">
              <label
                htmlFor={`${ids}-${field.name}`}
                className="text-xs font-medium text-muted-foreground"
              >
                {field.label}
                {field.required ? (
                  <span aria-hidden className="text-destructive">
                    {" "}
                    *
                  </span>
                ) : null}
              </label>
              <Input
                id={`${ids}-${field.name}`}
                inputMode={field.type === "url" ? "url" : undefined}
                autoComplete="off"
                spellCheck={field.type === "url" ? false : undefined}
                maxLength={field.max}
                placeholder={field.placeholder}
                list={
                  field.name === "referralPlatform"
                    ? `${ids}-platforms`
                    : undefined
                }
                aria-invalid={Boolean(error)}
                aria-describedby={
                  error ? `${ids}-${field.name}-error` : undefined
                }
                // Read-only (not disabled) while saving so focus can return
                // to Name right after the row is added.
                readOnly={pending}
                disabled={atLimit}
                className={cn("h-10 sm:h-9", error && "border-destructive")}
                {...register(field.name)}
              />
              {error ? (
                <p
                  id={`${ids}-${field.name}-error`}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
        <div className="grid gap-1 sm:col-span-2 lg:col-span-1">
          <span aria-hidden className="hidden text-xs lg:block">
            &nbsp;
          </span>
          <Button
            type="submit"
            loading={pending}
            disabled={atLimit}
            className="h-10 sm:h-9"
            title={
              atLimit ? `The table is full (${L.maxRows} rows)` : undefined
            }
          >
            {pending ? null : <PlusIcon />}
            Add
          </Button>
        </div>
      </div>
      <datalist id={`${ids}-platforms`}>
        {suggestions.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
      <p className="mt-2 text-xs text-muted-foreground">
        Only the name is required. Press Enter in any field to add the row.
      </p>
    </form>
  );
}
