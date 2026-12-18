"use client";

import dynamic from "next/dynamic";
import { useId, useMemo, useState } from "react";
import {
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  EllipsisVerticalIcon,
  ListTreeIcon,
  NotebookTextIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";

import { deleteStandard } from "@/actions/standards";
import { BarPortal } from "@/components/content/bar-slot";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  formatHours,
  platformBadgeClass,
  platformLabel,
  STANDARD_LIMITS,
} from "@/constants/standards";
import { useActionToast } from "@/hooks/use-action-toast";
import { buildTree, descendantIds } from "@/lib/standards/tree";
import { cn } from "@/lib/utils";
import type { Standard, StandardNode } from "@/types/standard";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const StandardFormDialog = dynamic(
  () =>
    import("@/components/standards/standard-form-dialog").then(
      (m) => m.StandardFormDialog,
    ),
  { loading: () => null },
);

type Dialog =
  | { kind: "create"; parentId: string | null }
  | { kind: "edit"; standard: Standard }
  | { kind: "delete"; standard: Standard }
  | null;

const COLUMNS =
  "md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,1.2fr)_minmax(0,1.4fr)_3.5rem_2.5rem] md:items-center md:gap-4";

/** Standards as hierarchical rows; `editable` adds CRUD controls. */
export function StandardsTree({
  standards,
  editable = false,
}: {
  standards: Standard[];
  editable?: boolean;
}) {
  // Unique per tree: edit and preview views can both be on the page.
  const uid = useId();
  const tree = useMemo(() => buildTree(standards), [standards]);
  const parentIds = useMemo(
    () => new Set(standards.map((s) => s.parentId).filter(Boolean) as string[]),
    [standards],
  );
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<Dialog>(null);
  const full = standards.length >= STANDARD_LIMITS.maxStandards;

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const renderRows = (nodes: StandardNode[]) =>
    nodes.map((node) => {
      const hasChildren = node.children.length > 0;
      const open = !collapsed.has(node.id);
      const groupId = `${uid}-children-${node.id}`;
      return (
        <li key={node.id}>
          <div
            className={cn(
              "relative border-b border-border px-4 py-3 transition-colors hover:bg-muted/40",
              COLUMNS,
              node.depth === 1 && "bg-card",
            )}
          >
            {/* Name with tree indentation */}
            <div className="flex min-w-0 items-start gap-1.5 pr-10 md:pr-0">
              {Array.from({ length: node.depth - 1 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="relative w-4 shrink-0 self-stretch before:absolute before:inset-y-[-0.75rem] before:left-1/2 before:w-px before:bg-border"
                />
              ))}
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggle(node.id)}
                  aria-expanded={open}
                  aria-controls={groupId}
                  aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}
                  className="-my-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <ChevronRightIcon
                    className={cn(
                      "size-4 transition-transform duration-200",
                      open && "rotate-90",
                    )}
                  />
                </button>
              ) : (
                <span
                  aria-hidden
                  className="inline-flex size-7 shrink-0 items-center justify-center"
                >
                  <span className="size-1.5 rounded-full bg-border" />
                </span>
              )}
              <span className="min-w-0">
                <span
                  className={cn(
                    "block break-words text-foreground",
                    node.depth === 1 ? "font-semibold" : "font-medium",
                  )}
                >
                  {node.name}
                </span>
                {hasChildren ? (
                  <span className="text-xs text-muted-foreground">
                    {node.children.length}{" "}
                    {node.children.length === 1 ? "item" : "items"}
                  </span>
                ) : null}
              </span>
            </div>

            {/* Details: labelled on mobile, columns on desktop */}
            <dl
              className="mt-2 grid gap-1 pl-[calc(var(--indent)+2.125rem)] text-sm md:contents"
              style={
                {
                  "--indent": `${(node.depth - 1) * 1.375}rem`,
                } as React.CSSProperties
              }
            >
              <Cell label="Platform">
                {node.platform ? (
                  <span
                    className={cn(
                      "inline-flex max-w-full rounded-full px-2.5 py-0.5 text-xs font-medium break-words ring-1 ring-inset",
                      platformBadgeClass(node.platform),
                    )}
                  >
                    {platformLabel(node.platform)}
                  </span>
                ) : null}
              </Cell>
              <Cell label="Hours">
                {formatHours(node) ? (
                  <span className="font-medium break-words text-foreground tabular-nums">
                    {formatHours(node)}
                  </span>
                ) : null}
              </Cell>
              <Cell label="Note">
                {node.note ? (
                  <NotePopover name={node.name} note={node.note} />
                ) : null}
              </Cell>
            </dl>

            <div className="absolute top-2.5 right-2 md:static md:flex md:justify-end">
              {editable ? (
                <RowMenu
                  node={node}
                  full={full}
                  onAddChild={() =>
                    setDialog({ kind: "create", parentId: node.id })
                  }
                  onEdit={() => setDialog({ kind: "edit", standard: node })}
                  onDelete={() => setDialog({ kind: "delete", standard: node })}
                />
              ) : null}
            </div>
          </div>
          {hasChildren ? (
            <ul id={groupId} role="group" hidden={!open}>
              {renderRows(node.children)}
            </ul>
          ) : null}
        </li>
      );
    });

  return (
    <div>
      {editable ? (
        <BarPortal>
          <Button
            size="sm"
            onClick={() => setDialog({ kind: "create", parentId: null })}
            disabled={full}
            className="min-h-11 sm:min-h-8"
          >
            <PlusIcon />
            Add standard
          </Button>
        </BarPortal>
      ) : null}

      {standards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
          <ListTreeIcon className="size-8 text-muted-foreground" />
          <p className="font-medium text-foreground">No standards yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {editable
              ? "Add your first standard, then nest items under it."
              : "Switch to Edit mode to add your first standard."}
          </p>
          {editable ? (
            <Button
              onClick={() => setDialog({ kind: "create", parentId: null })}
              className="mt-2 min-h-11 sm:min-h-9"
            >
              <PlusIcon />
              Add standard
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card/60">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
            <span className="text-xs text-muted-foreground">
              {standards.length}{" "}
              {standards.length === 1 ? "standard" : "standards"}
            </span>
            {parentIds.size > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 shrink-0 text-xs"
                onClick={() =>
                  setCollapsed(
                    collapsed.size > 0 ? new Set() : new Set(parentIds),
                  )
                }
              >
                {collapsed.size > 0 ? (
                  <ChevronsUpDownIcon />
                ) : (
                  <ChevronsDownUpIcon />
                )}
                {collapsed.size > 0 ? "Expand all" : "Collapse all"}
              </Button>
            ) : null}
          </div>
          {/* Column headings: same grid as the rows */}
          <div
            aria-hidden
            className={cn(
              "hidden border-b border-border bg-muted/50 px-4 py-2 text-xs font-medium tracking-wide text-muted-foreground uppercase",
              COLUMNS,
            )}
          >
            <span className="pl-[2.125rem]">Name</span>
            <span>Platform</span>
            <span>Hours</span>
            <span>Note</span>
            <span />
          </div>
          <ul aria-label="Pricing standards">{renderRows(tree)}</ul>
        </div>
      )}

      {editable && dialog?.kind === "create" ? (
        <StandardFormDialog
          key={`create-${dialog.parentId ?? "top"}`}
          open
          onOpenChange={(o) => !o && setDialog(null)}
          standards={standards}
          parentId={dialog.parentId}
        />
      ) : null}
      {editable && dialog?.kind === "edit" ? (
        <StandardFormDialog
          key={`edit-${dialog.standard.id}`}
          open
          onOpenChange={(o) => !o && setDialog(null)}
          standards={standards}
          standard={dialog.standard}
        />
      ) : null}
      {editable && dialog?.kind === "delete" ? (
        <DeleteDialog
          standard={dialog.standard}
          nested={descendantIds(standards, dialog.standard.id).size}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}

/** Note icon; opens the full note in a popup. */
function NotePopover({ name, note }: { name: string; note: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Show note for ${name}`}
          title="Show note"
          className="size-11 border border-border text-muted-foreground hover:text-foreground aria-expanded:border-primary/60 md:size-8"
        >
          <NotebookTextIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
      >
        <div className="flex items-center gap-2 border-b px-4 py-2.5">
          <NotebookTextIcon className="size-4 text-primary" />
          <p className="min-w-0 truncate text-sm font-semibold">{name}</p>
        </div>
        <p className="max-h-64 overflow-y-auto px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-line text-foreground">
          {note}
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Cell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  if (!children) {
    return <div className="hidden md:block" aria-hidden />;
  }
  return (
    <div className="flex min-w-0 gap-2 md:block">
      <dt className="w-24 shrink-0 text-xs text-muted-foreground md:sr-only">
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function RowMenu({
  node,
  full,
  onAddChild,
  onEdit,
  onDelete,
}: {
  node: StandardNode;
  full: boolean;
  onAddChild: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const tooDeep = node.depth >= STANDARD_LIMITS.maxDepth;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${node.name}`}
          className="size-11 md:size-8"
        >
          <EllipsisVerticalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={onEdit}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onAddChild} disabled={tooDeep || full}>
          <PlusIcon />
          {tooDeep ? "Max depth reached" : "Add child"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DeleteDialog({
  standard,
  nested,
  onClose,
}: {
  standard: Standard;
  nested: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const { pending, run } = useActionToast();

  function onDelete() {
    run(() => deleteStandard(standard.id), {
      success:
        nested > 0
          ? `Deleted with ${nested} nested standards`
          : "Standard deleted",
      onSuccess: () => {
        onClose();
        router.refresh();
      },
    });
  }

  return (
    <AlertDialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{standard.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {nested > 0
              ? `This also deletes the ${nested} ${nested === 1 ? "standard" : "standards"} nested under it. This can't be undone.`
              : "This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            loading={pending}
            onClick={(event) => {
              event.preventDefault();
              onDelete();
            }}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending
              ? "Deleting…"
              : nested > 0
                ? `Delete all ${nested + 1}`
                : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
