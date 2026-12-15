"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { createPrompt, updatePrompt } from "@/actions/prompts";
import { FieldError } from "@/components/forms/field-error";
import { MarkdownPreview } from "@/components/prompts/markdown-preview";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PROMPT_LIMITS } from "@/constants/prompts";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Prompt } from "@/types/prompt";
import {
  promptFormSchema,
  type PromptFormInput,
  type PromptFormValues,
} from "@/validations/prompt";

function defaultsOf(prompt?: Prompt): PromptFormInput {
  return { title: prompt?.title ?? "", prompt: prompt?.prompt ?? "" };
}

/** Create or edit a prompt: title + markdown with Write / Preview tabs. */
export function PromptFormDialog({
  open,
  onOpenChange,
  prompt,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prompt?: Prompt;
  /** Called with the saved prompt's id. */
  onSaved?: (id: string) => void;
}) {
  const editing = Boolean(prompt);
  const ids = useId();
  const { pending, run } = useActionToast();
  const [tab, setTab] = useState("write");
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PromptFormInput, unknown, PromptFormValues>({
    resolver: zodResolver(promptFormSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaultsOf(prompt),
  });
  const text = useWatch({ control, name: "prompt" }) ?? "";

  function onSubmit(values: PromptFormValues) {
    run(
      () => (prompt ? updatePrompt(prompt.id, values) : createPrompt(values)),
      {
        success: editing ? "Prompt saved" : "Prompt created",
        onSuccess: (result) => {
          onOpenChange(false);
          if (!editing) reset(defaultsOf());
          setTab("write");
          onSaved?.(result.id);
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        onOpenChange(next);
        if (!next) {
          reset(defaultsOf(prompt));
          setTab("write");
        }
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit prompt" : "New prompt"}</DialogTitle>
          <DialogDescription>
            Only you can see your prompts. Markdown is supported.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-2">
            <Label htmlFor={`${ids}-title`}>
              Title
              <span aria-hidden className="text-destructive">
                *
              </span>
            </Label>
            <Input
              id={`${ids}-title`}
              autoComplete="off"
              maxLength={PROMPT_LIMITS.titleMax}
              placeholder="e.g. Code review checklist"
              aria-invalid={Boolean(errors.title)}
              disabled={pending}
              {...register("title")}
            />
            <FieldError message={errors.title?.message} />
          </div>

          <div className="grid gap-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor={`${ids}-prompt`}>
                Prompt
                <span aria-hidden className="text-destructive">
                  *
                </span>
              </Label>
              <span
                className={
                  text.length > PROMPT_LIMITS.promptMax
                    ? "text-xs text-destructive tabular-nums"
                    : "text-xs text-muted-foreground tabular-nums"
                }
              >
                {text.length.toLocaleString("en-US")} /{" "}
                {PROMPT_LIMITS.promptMax.toLocaleString("en-US")}
              </span>
            </div>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="write">Write</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>
              {/* forceMount keeps the textarea registered while previewing. */}
              <TabsContent
                value="write"
                forceMount
                className="data-[state=inactive]:hidden"
              >
                <Textarea
                  id={`${ids}-prompt`}
                  rows={14}
                  spellCheck={false}
                  placeholder={
                    "# Role\nYou are a senior reviewer…\n\n## Steps\n1. …"
                  }
                  aria-invalid={Boolean(errors.prompt)}
                  disabled={pending}
                  className="min-h-64 font-mono text-[0.82rem] leading-relaxed"
                  {...register("prompt")}
                />
              </TabsContent>
              <TabsContent value="preview">
                <div className="min-h-64 rounded-md border bg-background p-4">
                  {text.trim() ? (
                    <MarkdownPreview source={text} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nothing to preview yet.
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
            <FieldError message={errors.prompt?.message} />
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
            <Button type="submit" loading={pending}>
              {pending ? "Saving…" : editing ? "Save prompt" : "Create prompt"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
