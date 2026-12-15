"use client";

import { useMemo, useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import {
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  CircleAlertIcon,
  FileArchiveIcon,
  FileIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
  GlobeIcon,
  HardDriveIcon,
  LockIcon,
  PresentationIcon,
  Trash2Icon,
} from "lucide-react";

import { deleteUnusedStorageFile } from "@/actions/storage-map";
import { StorageMapAbout } from "@/components/storage-map/storage-map-about";
import { StorageUsageBar } from "@/components/storage-map/storage-usage-bar";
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
  folderPurpose,
  STORAGE_BUCKETS_INFO,
  STORAGE_MAP_PAGE_SIZE,
  isTrackedBucket,
  type StorageTrackedBucket,
} from "@/constants/storage-map";
import type { StorageMapBucket, StorageUsage } from "@/data/storage";
import { useActionToast } from "@/hooks/use-action-toast";
import { formatBytes } from "@/lib/format-bytes";
import {
  allFolderPaths,
  buildStorageTree,
  type StorageFile,
  type StorageFolder,
} from "@/lib/storage-map/tree";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function fileIcon(name: string) {
  const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  if (["png", "jpg", "jpeg", "webp", "avif", "gif", "svg"].includes(ext))
    return { Icon: FileImageIcon, tone: "text-violet-500" };
  if (["xls", "xlsx", "csv"].includes(ext))
    return { Icon: FileSpreadsheetIcon, tone: "text-emerald-600" };
  if (["ppt", "pptx"].includes(ext))
    return { Icon: PresentationIcon, tone: "text-orange-500" };
  if (ext === "zip") return { Icon: FileArchiveIcon, tone: "text-amber-600" };
  if (["pdf", "doc", "docx", "txt", "md"].includes(ext))
    return {
      Icon: FileTextIcon,
      tone: ext === "pdf" ? "text-red-500" : "text-blue-500",
    };
  return { Icon: FileIcon, tone: "text-muted-foreground" };
}

/** "jpg, png, webp" from MIME types. */
function typesLabel(types: string[] | null) {
  if (!types || types.length === 0) return "any file type";
  const names = types.map((t) => {
    const sub = t.split("/")[1] ?? t;
    if (sub.includes("wordprocessingml")) return "docx";
    if (sub.includes("spreadsheetml")) return "xlsx";
    if (sub.includes("presentationml")) return "pptx";
    if (sub === "msword") return "doc";
    if (sub === "vnd.ms-excel") return "xls";
    if (sub === "vnd.ms-powerpoint") return "ppt";
    if (sub === "jpeg") return "jpg";
    if (sub === "plain") return "txt";
    if (sub === "markdown") return "md";
    return sub;
  });
  return [...new Set(names)].join(", ");
}

function UnusedBadge({ count }: { count?: number }) {
  return (
    <span
      title="No database row points at this file — it's a leftover that can be deleted"
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.7rem] font-medium text-amber-700 dark:text-amber-400"
    >
      <CircleAlertIcon className="size-3" />
      {count === undefined ? "Unused" : `${count} unused`}
    </span>
  );
}

function Totals({ folder }: { folder: StorageFolder }) {
  return (
    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
      {folder.fileCount} {folder.fileCount === 1 ? "file" : "files"} ·{" "}
      {formatBytes(folder.bytes)}
    </span>
  );
}

type TreeState = {
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
  showAll: Set<string>;
  setShowAll: (key: string) => void;
};

/** Trash button (unused files only) with a confirmation. */
function DeleteFileButton({
  bucketId,
  file,
}: {
  bucketId: StorageTrackedBucket;
  file: StorageFile;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, run } = useActionToast();

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Delete unused file ${file.name}`}
        title="Delete from storage"
        onClick={() => setOpen(true)}
      >
        <Trash2Icon className="size-3.5" />
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => !pending && setOpen(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this unused file?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="grid gap-2">
                <p>
                  No database row points at it. It&apos;s removed from Storage
                  for good.
                </p>
                <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs break-all text-foreground">
                  {bucketId}/{file.path}
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={pending}
              onClick={(event) => {
                event.preventDefault();
                run(
                  () => deleteUnusedStorageFile({ bucketId, path: file.path }),
                  {
                    success: "File deleted from storage",
                    onSuccess: () => {
                      setOpen(false);
                      router.refresh();
                    },
                  },
                );
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function FileRow({ bucketId, file }: { bucketId: string; file: StorageFile }) {
  const { Icon, tone } = fileIcon(file.name);
  return (
    <li className="flex items-center gap-2.5 rounded-md py-1.5 pr-2 pl-1 hover:bg-muted/50">
      <Icon aria-hidden className={cn("size-4 shrink-0", tone)} />
      <span
        className="min-w-0 flex-1 truncate font-mono text-[0.8rem] text-foreground"
        title={file.path}
      >
        {file.name}
      </span>
      {file.inUse === false ? <UnusedBadge /> : null}
      {file.inUse === false && isTrackedBucket(bucketId) ? (
        <DeleteFileButton bucketId={bucketId} file={file} />
      ) : null}
      <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:inline">
        {dateFormat.format(new Date(file.createdAt))}
      </span>
      <span className="w-16 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {formatBytes(file.size)}
      </span>
    </li>
  );
}

/** Folders then files of one folder, indented under a guide line. */
function FolderContents({
  bucketId,
  folder,
  state,
}: {
  bucketId: string;
  folder: StorageFolder;
  state: TreeState;
}) {
  const listKey = `${bucketId}:${folder.path}`;
  const all = state.showAll.has(listKey);
  const files = all
    ? folder.files
    : folder.files.slice(0, STORAGE_MAP_PAGE_SIZE);

  if (folder.folders.length === 0 && folder.files.length === 0) {
    return (
      <p className="py-1.5 pl-1 text-xs text-muted-foreground italic">Empty</p>
    );
  }

  return (
    <ul className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5">
      {folder.folders.map((child) => (
        <FolderNode
          key={child.path}
          bucketId={bucketId}
          folder={child}
          state={state}
        />
      ))}
      {files.map((file) => (
        <FileRow key={file.path} bucketId={bucketId} file={file} />
      ))}
      {!all && folder.files.length > STORAGE_MAP_PAGE_SIZE ? (
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-1 text-xs"
            onClick={() => state.setShowAll(listKey)}
          >
            Show all {folder.files.length} files
          </Button>
        </li>
      ) : null}
    </ul>
  );
}

function FolderNode({
  bucketId,
  folder,
  state,
}: {
  bucketId: string;
  folder: StorageFolder;
  state: TreeState;
}) {
  const key = `${bucketId}:${folder.path}`;
  const open = state.isOpen(key);
  const purpose = folderPurpose(bucketId, folder.segments);
  const Icon = open ? FolderOpenIcon : FolderIcon;

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => state.toggle(key)}
        className="flex w-full items-start gap-2 rounded-md py-1.5 pr-2 pl-1 text-left hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-90",
          )}
        />
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
        <span className="flex min-w-0 flex-1 flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:items-baseline">
          <span
            className="truncate font-mono text-[0.8rem] font-medium text-foreground"
            title={folder.path}
          >
            {folder.name}/
          </span>
          <span
            className={cn(
              "text-xs",
              purpose
                ? "text-muted-foreground"
                : "text-amber-700 dark:text-amber-400",
            )}
          >
            {purpose ?? "Not described — not created by the app"}
          </span>
        </span>
        {folder.unusedCount > 0 ? (
          <UnusedBadge count={folder.unusedCount} />
        ) : null}
        <Totals folder={folder} />
      </button>
      {open ? (
        <div className="ml-[1.1rem] min-w-0 border-l border-border/70 pl-2 sm:pl-3">
          <FolderContents bucketId={bucketId} folder={folder} state={state} />
        </div>
      ) : null}
    </li>
  );
}

function BucketCard({
  bucket,
  tree,
  state,
}: {
  bucket: StorageMapBucket;
  tree: StorageFolder;
  state: TreeState;
}) {
  const key = `${bucket.id}:`;
  const open = state.isOpen(key);
  const info = STORAGE_BUCKETS_INFO[bucket.id];

  return (
    <section className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => state.toggle(key)}
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:p-5"
      >
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "mt-2.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-90",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            bucket.public
              ? "bg-sky-500/12 text-sky-600 dark:text-sky-400"
              : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
          )}
        >
          <HardDriveIcon className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wider text-muted-foreground uppercase">
              <HardDriveIcon className="size-3" />
              Bucket
            </span>
            <span className="font-mono text-sm font-semibold text-foreground sm:text-base">
              {bucket.id}
            </span>
            {bucket.public ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[0.7rem] font-semibold text-sky-700 dark:text-sky-400">
                <GlobeIcon className="size-3" />
                Public
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-700 dark:text-emerald-400">
                <LockIcon className="size-3" />
                Private
              </span>
            )}
            {tree.unusedCount > 0 ? (
              <UnusedBadge count={tree.unusedCount} />
            ) : null}
          </span>
          <span
            className={cn(
              "mt-1 block text-sm",
              info
                ? "text-foreground/80"
                : "text-amber-700 dark:text-amber-400",
            )}
          >
            {info
              ? info.purpose
              : "Not described — this bucket wasn't created by the app's migrations"}
          </span>
          <span className="mt-1.5 block text-xs text-muted-foreground">
            {bucket.fileSizeLimit
              ? `Max ${formatBytes(bucket.fileSizeLimit)} per file`
              : "No size limit"}{" "}
            · {typesLabel(bucket.allowedMimeTypes)}
            {info ? ` · used by ${info.usedBy}` : ""}
          </span>
        </span>
        <span className="mt-1 hidden text-right sm:block">
          <span className="block text-sm font-semibold text-foreground tabular-nums">
            {formatBytes(tree.bytes)}
          </span>
          <span className="block text-xs text-muted-foreground tabular-nums">
            {tree.fileCount} {tree.fileCount === 1 ? "file" : "files"}
          </span>
        </span>
      </button>
      {open ? (
        <div className="border-t border-border/70 bg-muted/20 px-3 py-3 sm:px-5">
          <FolderContents bucketId={bucket.id} folder={tree} state={state} />
        </div>
      ) : null}
    </section>
  );
}

/** Buckets → folders → files, all collapsible. Names only: nothing is downloaded. */
export function StorageMapTree({
  buckets,
  truncated,
  usage,
}: {
  buckets: StorageMapBucket[];
  truncated: boolean;
  /** Exact per-bucket totals for the usage bar (null if unavailable). */
  usage: StorageUsage | null;
}) {
  const trees = useMemo(
    () =>
      buckets.map((bucket) => ({
        bucket,
        tree: buildStorageTree(bucket.objects),
      })),
    [buckets],
  );

  const everyKey = useMemo(
    () =>
      trees.flatMap(({ bucket, tree }) => [
        `${bucket.id}:`,
        ...allFolderPaths(tree).map((p) => `${bucket.id}:${p}`),
      ]),
    [trees],
  );

  // Opens on: every bucket and its top-level folders.
  const [open, setOpen] = useState<Set<string>>(
    () =>
      new Set(
        trees.flatMap(({ bucket, tree }) => [
          `${bucket.id}:`,
          ...tree.folders.map((f) => `${bucket.id}:${f.path}`),
        ]),
      ),
  );
  const [showAll, setShowAllState] = useState<Set<string>>(() => new Set());

  const state: TreeState = {
    isOpen: (key) => open.has(key),
    toggle: (key) =>
      setOpen((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
    showAll,
    setShowAll: (key) => setShowAllState((prev) => new Set(prev).add(key)),
  };

  const totals = trees.reduce(
    (acc, { bucket, tree }) => ({
      files: acc.files + tree.fileCount,
      bytes: acc.bytes + tree.bytes,
      unused: acc.unused + tree.unusedCount,
      public: acc.public + (bucket.public ? 1 : 0),
    }),
    { files: 0, bytes: 0, unused: 0, public: 0 },
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              Storage map
            </h1>
            <StorageMapAbout />
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Live view of your Supabase Storage. Files are listed by name only —
            nothing is downloaded or previewed.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(new Set(everyKey))}
          >
            <ChevronsUpDownIcon />
            Expand all
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(new Set())}
          >
            <ChevronsDownUpIcon />
            Collapse all
          </Button>
        </div>
      </div>

      {usage ? <StorageUsageBar usage={usage} /> : null}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Buckets",
            value: `${buckets.length}`,
            hint: `${totals.public} public · ${buckets.length - totals.public} private`,
          },
          { label: "Files", value: `${totals.files}`, hint: "in all buckets" },
          {
            label: "Used space",
            value: formatBytes(totals.bytes),
            hint: "file sizes added up",
          },
          {
            label: "Unused files",
            value: `${totals.unused}`,
            hint: totals.unused > 0 ? "no row points at them" : "all good",
            warn: totals.unused > 0,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={cn(
              "rounded-xl border border-border/80 bg-card p-4",
              stat.warn && "border-amber-500/40 bg-amber-500/5",
            )}
          >
            <dt className="text-xs font-medium text-muted-foreground">
              {stat.label}
            </dt>
            <dd className="mt-1 text-xl font-semibold text-foreground tabular-nums">
              {stat.value}
            </dd>
            <dd className="text-xs text-muted-foreground">{stat.hint}</dd>
          </div>
        ))}
      </dl>

      {truncated ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-2.5 text-sm text-amber-800 dark:text-amber-300">
          Showing the first 5,000 files only.
        </p>
      ) : null}

      {trees.length === 0 ? (
        <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
          No buckets yet.
        </p>
      ) : (
        trees.map(({ bucket, tree }) => (
          <BucketCard
            key={bucket.id}
            bucket={bucket}
            tree={tree}
            state={state}
          />
        ))
      )}
    </div>
  );
}
