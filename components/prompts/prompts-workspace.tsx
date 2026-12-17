"use client";

import { useMemo, useRef, useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { toast } from "sonner";

import { deletePrompt, setPromptStarred } from "@/actions/prompts";
import { MarkdownPreview } from "@/components/prompts/markdown-preview";
import { PromptFormDialog } from "@/components/prompts/prompt-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PROMPT_LIMITS } from "@/constants/prompts";
import { useActionToast } from "@/hooks/use-action-toast";
import { cn } from "@/lib/utils";
import type { Prompt } from "@/types/prompt";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** First meaningful line without markdown symbols, for the list. */
function snippetOf(markdown: string) {
  const line =
    markdown
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !/^(```|---|\*\*\*)/.test(l)) ?? "";
  return line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^[-*+]\s+|^\d+\.\s+|^>\s*/, "")
    .replace(/[*_`~]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

/** Copies text; `copied` is true for a moment afterwards. */
function useCopy() {
  const [copied, setCopied] = useState(false);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Prompt copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy — select the text and copy it instead");
    }
  }
  return { copied, copy };
}

function CopyButton({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button type="button" size="sm" onClick={() => void copy(text)}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "Copied" : "Copy prompt"}
    </Button>
  );
}

/** One-click copy on a list card (sits over the card's right edge). */
function QuickCopyButton({ title, text }: { title: string; text: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={copied ? `Copied ${title}` : `Copy ${title}`}
      title={copied ? "Copied" : "Copy prompt"}
      onClick={() => void copy(text)}
      className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
    >
      {copied ? (
        <CheckIcon className="text-[color:var(--link)]" />
      ) : (
        <CopyIcon />
      )}
    </Button>
  );
}

/**
 * The user's prompts: a list on the left, the selected prompt on the right
 * with Copy, Star and Preview / Markdown tabs. `editable` adds create, edit
 * and delete.
 */
export function PromptsWorkspace({
  prompts,
  editable = false,
}: {
  prompts: Prompt[];
  editable?: boolean;
}) {
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    prompts[0]?.id ?? null,
  );
  const [query, setQuery] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  // Optimistic stars while the server catches up.
  const [starOverrides, setStarOverrides] = useState<Record<string, boolean>>(
    {},
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Prompt | undefined>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { pending: deleting, run } = useActionToast();

  const all = useMemo(
    () =>
      prompts
        .map((p) => ({ ...p, isStarred: starOverrides[p.id] ?? p.isStarred }))
        .sort(
          (a, b) =>
            Number(b.isStarred) - Number(a.isStarred) ||
            b.updatedAt.localeCompare(a.updatedAt),
        ),
    [prompts, starOverrides],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (p) =>
        (!starredOnly || p.isStarred) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.prompt.toLowerCase().includes(q)),
    );
  }, [all, query, starredOnly]);

  const selected =
    visible.find((p) => p.id === selectedId) ?? visible[0] ?? undefined;
  const starredCount = all.filter((p) => p.isStarred).length;

  function select(id: string) {
    setSelectedId(id);
    // On small screens the panel is below the list: bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function toggleStar(prompt: Prompt) {
    const next = !prompt.isStarred;
    setStarOverrides((o) => ({ ...o, [prompt.id]: next }));
    const result = await setPromptStarred(prompt.id, next);
    if (result.status !== "success") {
      setStarOverrides((o) => ({ ...o, [prompt.id]: !next }));
      toast.error(result.message);
      return;
    }
    router.refresh();
  }

  function openCreate() {
    setEditing(undefined);
    setFormOpen(true);
  }

  const atLimit = prompts.length >= PROMPT_LIMITS.maxPrompts;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
      {/* List */}
      <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-20">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts"
            aria-label="Search prompts"
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={starredOnly ? "secondary" : "ghost"}
            aria-pressed={starredOnly}
            onClick={() => setStarredOnly((v) => !v)}
            className="h-8"
          >
            <StarIcon
              className={cn(starredOnly && "fill-amber-400 text-amber-500")}
            />
            Starred · {starredCount}
          </Button>
          {editable ? (
            <Button
              type="button"
              size="sm"
              className="ml-auto h-8"
              disabled={atLimit}
              title={
                atLimit
                  ? `You can have at most ${PROMPT_LIMITS.maxPrompts} prompts`
                  : undefined
              }
              onClick={openCreate}
            >
              <PlusIcon />
              New prompt
            </Button>
          ) : null}
        </div>

        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            {all.length === 0
              ? editable
                ? "No prompts yet — create your first one."
                : "No prompts yet. Switch to Edit mode to add one."
              : "No prompts match."}
          </p>
        ) : (
          <ul className="grid max-h-[26rem] min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5 overflow-x-hidden overflow-y-auto pr-1 lg:max-h-[calc(100dvh-14rem)]">
            {visible.map((p) => {
              const active = p.id === selected?.id;
              return (
                <li key={p.id} className="relative min-w-0">
                  <button
                    type="button"
                    onClick={() => select(p.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full min-w-0 items-start gap-2.5 rounded-lg border py-2.5 pr-11 pl-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      active
                        ? "border-primary/50 bg-primary/10"
                        : "border-transparent bg-card hover:border-border hover:bg-muted/50",
                    )}
                  >
                    <StarIcon
                      aria-label={p.isStarred ? "Starred" : undefined}
                      aria-hidden={!p.isStarred}
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        p.isStarred
                          ? "fill-amber-400 text-amber-500"
                          : "text-muted-foreground/40",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {p.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {snippetOf(p.prompt) || "—"}
                      </span>
                    </span>
                  </button>
                  <QuickCopyButton title={p.title} text={p.prompt} />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Selected prompt */}
      <section
        ref={panel}
        aria-label="Selected prompt"
        className="min-w-0 scroll-mt-20 rounded-xl border border-border bg-card shadow-xs"
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-start gap-3 border-b p-4 sm:p-5">
              <div className="min-w-0 flex-1">
                <h2 className="font-heading text-xl font-semibold tracking-tight break-words text-foreground">
                  {selected.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  Updated {dateFormat.format(new Date(selected.updatedAt))} ·{" "}
                  {selected.prompt.length.toLocaleString("en-US")} characters
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-pressed={selected.isStarred}
                  aria-label={selected.isStarred ? "Unstar" : "Star"}
                  title={selected.isStarred ? "Unstar" : "Star"}
                  onClick={() => void toggleStar(selected)}
                >
                  <StarIcon
                    className={cn(
                      selected.isStarred && "fill-amber-400 text-amber-500",
                    )}
                  />
                </Button>
                {editable ? (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label="Edit prompt"
                      title="Edit"
                      onClick={() => {
                        setEditing(selected);
                        setFormOpen(true);
                      }}
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Delete prompt"
                      title="Delete"
                      onClick={() => setDeleteOpen(true)}
                    >
                      <Trash2Icon />
                    </Button>
                  </>
                ) : null}
                <CopyButton text={selected.prompt} />
              </div>
            </div>

            <Tabs defaultValue="preview" className="p-4 sm:p-5">
              <TabsList>
                <TabsTrigger value="preview">Preview</TabsTrigger>
                <TabsTrigger value="markdown">Markdown</TabsTrigger>
              </TabsList>
              <TabsContent value="preview" className="mt-3">
                <MarkdownPreview source={selected.prompt} />
              </TabsContent>
              <TabsContent value="markdown" className="mt-3">
                <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-4 font-mono text-[0.8rem] leading-relaxed whitespace-pre-wrap text-foreground">
                  {selected.prompt}
                </pre>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
            <SparklesIcon className="size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">
              Your most used prompts, one click to copy
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Pick a prompt on the left to see it here.
            </p>
            {editable && all.length === 0 ? (
              <Button type="button" onClick={openCreate}>
                <PlusIcon />
                New prompt
              </Button>
            ) : null}
          </div>
        )}
      </section>

      {editable ? (
        <PromptFormDialog
          key={editing?.id ?? "new"}
          open={formOpen}
          onOpenChange={setFormOpen}
          prompt={editing}
          onSaved={(id) => {
            setSelectedId(id);
            setQuery("");
            router.refresh();
          }}
        />
      ) : null}

      {editable && selected ? (
        <AlertDialog
          open={deleteOpen}
          onOpenChange={(next) => !deleting && setDeleteOpen(next)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="break-words">
                Delete “{selected.title}”?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This prompt is removed for good.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                loading={deleting}
                onClick={(event) => {
                  event.preventDefault();
                  const id = selected.id;
                  run(() => deletePrompt(id), {
                    success: "Prompt deleted",
                    onSuccess: () => {
                      setDeleteOpen(false);
                      setSelectedId(
                        visible.find((p) => p.id !== id)?.id ?? null,
                      );
                      router.refresh();
                    },
                  });
                }}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {deleting ? "Deleting…" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
