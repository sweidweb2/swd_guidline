"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";
import {
  CheckCircle2Icon,
  ChevronDownIcon,
  CircleAlertIcon,
  ClockIcon,
  DatabaseIcon,
  DownloadIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AUTH_USERS_SOURCE,
  BACKUP_FORMATS,
  type BackupFormat,
} from "@/constants/backup";
import type { BackupManifest } from "@/lib/backup/types";
import { downloadUrl } from "@/lib/download";
import { cn } from "@/lib/utils";

import { fetchManifest, runBackup, type BackupProgress } from "./run-backup";

type Job = {
  id: string;
  format: BackupFormat;
  status: "queued" | "running" | "done" | "error";
  progress: BackupProgress;
  url?: string;
  fileName?: string;
  error?: string;
};

const formatLabel = (f: BackupFormat) =>
  BACKUP_FORMATS.find((x) => x.value === f)?.label ?? f;

function percentOf(p: BackupProgress) {
  if (!p.rowsTotal) return 0;
  return Math.min(100, Math.round((p.rowsDone / p.rowsTotal) * 100));
}

function notify(title: string, body: string) {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "granted") new Notification(title, { body });
}

export function BackupPanel() {
  const [manifest, setManifest] = useState<BackupManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const running = useRef(false);
  const abort = useRef<AbortController | null>(null);

  const loadManifest = useCallback(() => {
    const controller = new AbortController();
    fetchManifest(controller.signal)
      .then(setManifest)
      .catch((error: Error) => {
        if (error.name !== "AbortError") setManifestError(error.message);
      });
    return controller;
  }, []);

  useEffect(() => {
    const controller = loadManifest();
    return () => controller.abort();
  }, [loadManifest]);

  const update = (id: string, patch: Partial<Job>) =>
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));

  // Queue: jobs run one at a time, oldest first.
  const queue = useRef<{ id: string; format: BackupFormat }[]>([]);
  const urls = useRef<string[]>([]);

  const pump = () => {
    if (running.current) return;
    const next = queue.current.shift();
    if (!next) return;
    running.current = true;
    const controller = new AbortController();
    abort.current = controller;
    update(next.id, { status: "running" });

    runBackup(
      next.format,
      (progress) => update(next.id, { progress }),
      controller.signal,
    )
      .then(({ blob, fileName }) => {
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        update(next.id, {
          status: "done",
          url,
          fileName,
          progress: { rowsDone: 1, rowsTotal: 1, step: "Done" },
        });
        downloadUrl(url, fileName);
        toast.success(`Backup ready: ${fileName}`);
        notify("Backup ready", `${fileName} has been downloaded.`);
      })
      .catch((error: Error) => {
        const message =
          error.name === "AbortError" ? "Cancelled" : error.message;
        update(next.id, { status: "error", error: message });
        if (error.name !== "AbortError") {
          toast.error(`Backup failed: ${message}`);
          notify("Backup failed", message);
        }
      })
      .finally(() => {
        running.current = false;
        abort.current = null;
        pump();
      });
  };

  // Warn before leaving while an export is running or queued.
  const busy = jobs.some(
    (j) => j.status === "queued" || j.status === "running",
  );
  useEffect(() => {
    if (!busy) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [busy]);

  // Stop work and free downloaded files' memory when leaving the page.
  useEffect(
    () => () => {
      queue.current = [];
      abort.current?.abort();
      for (const url of urls.current) URL.revokeObjectURL(url);
    },
    [],
  );

  function enqueue(format: BackupFormat) {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      void Notification.requestPermission();
    }
    const id = nanoid(8);
    queue.current.push({ id, format });
    setJobs((prev) => [
      {
        id,
        format,
        status: "queued",
        progress: { rowsDone: 0, rowsTotal: 0, step: "Waiting in queue" },
      },
      ...prev,
    ]);
    toast.message(`${formatLabel(format)} backup added to the queue`);
    pump();
  }

  function cancel(job: Job) {
    if (job.status === "running") abort.current?.abort();
    else if (job.status === "queued")
      update(job.id, { status: "error", error: "Cancelled" });
  }

  const totalRows = manifest?.sources.reduce((s, x) => s + x.rows, 0) ?? 0;

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Backup
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Export a full copy of every table and your Supabase users, plus
            every stored file: project and media images, pricing covers and
            pricing files.
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="min-h-11 w-full sm:min-h-9 sm:w-auto">
              <DownloadIcon />
              Export
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            {BACKUP_FORMATS.map((f) => (
              <DropdownMenuItem
                key={f.value}
                onSelect={() => enqueue(f.value)}
                className="flex-col items-start gap-0.5 py-2"
              >
                <span className="font-medium">{f.label}</span>
                <span className="text-xs text-muted-foreground">
                  {f.description}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {jobs.length > 0 ? (
        <section
          aria-labelledby="queue-heading"
          className="flex flex-col gap-3"
        >
          <h2 id="queue-heading" className="text-sm font-semibold">
            Export queue
          </h2>
          <ul className="flex flex-col gap-2" aria-live="polite">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} onCancel={() => cancel(job)} />
            ))}
          </ul>
        </section>
      ) : null}

      <section
        aria-labelledby="tables-heading"
        className="overflow-hidden rounded-xl border bg-card"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h2 id="tables-heading" className="text-sm font-semibold">
              Included in the backup
            </h2>
            <p className="text-xs text-muted-foreground">
              {manifest
                ? `${manifest.sources.length} sources · ${totalRows.toLocaleString("en-US")} rows`
                : "Counting rows…"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Refresh row counts"
            title="Refresh row counts"
            onClick={() => {
              setManifest(null);
              setManifestError(null);
              loadManifest();
            }}
            className="size-11 sm:size-8"
          >
            <RefreshCwIcon />
          </Button>
        </div>
        {manifestError ? (
          <p className="flex items-center gap-2 px-4 py-6 text-sm text-destructive">
            <CircleAlertIcon className="size-4" />
            {manifestError}
          </p>
        ) : (
          <ul className="divide-y">
            {(manifest?.sources ?? Array.from({ length: 8 }, () => null)).map(
              (item, i) => (
                <li
                  key={item?.source ?? i}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  {item ? (
                    <>
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.source === AUTH_USERS_SOURCE ? (
                          <UsersIcon className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <DatabaseIcon className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate font-mono text-[0.8rem]">
                          {item.source}
                        </span>
                        {item.source === AUTH_USERS_SOURCE ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[0.7rem] text-muted-foreground">
                            Supabase Auth
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {item.rows.toLocaleString("en-US")}{" "}
                        {item.rows === 1 ? "row" : "rows"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-4 w-14" />
                    </>
                  )}
                </li>
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}

function JobRow({ job, onCancel }: { job: Job; onCancel: () => void }) {
  const pct = job.status === "done" ? 100 : percentOf(job.progress);
  const Icon =
    job.status === "done"
      ? CheckCircle2Icon
      : job.status === "error"
        ? CircleAlertIcon
        : job.status === "running"
          ? LoaderCircleIcon
          : ClockIcon;

  return (
    <li className="rounded-xl border bg-card px-4 py-3">
      <div className="flex items-center gap-3">
        <Icon
          className={cn(
            "size-4 shrink-0",
            job.status === "running" && "animate-spin text-primary",
            job.status === "done" && "text-primary",
            job.status === "error" && "text-destructive",
            job.status === "queued" && "text-muted-foreground",
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {formatLabel(job.format)}
            <span className="ml-2 font-normal text-muted-foreground">
              {job.status === "queued"
                ? "Queued"
                : job.status === "running"
                  ? `${job.progress.step} · ${job.progress.rowsDone.toLocaleString("en-US")} / ${job.progress.rowsTotal.toLocaleString("en-US")} ${job.progress.unit ?? "rows"}`
                  : job.status === "done"
                    ? job.fileName
                    : job.error}
            </span>
          </p>
        </div>
        {job.status === "running" ? (
          <span className="shrink-0 text-sm font-medium tabular-nums">
            {pct}%
          </span>
        ) : null}
        {job.status === "done" && job.url && job.fileName ? (
          <Button
            variant="outline"
            size="sm"
            className="min-h-9 shrink-0"
            aria-label="Download again"
            onClick={() => downloadUrl(job.url!, job.fileName!)}
          >
            <DownloadIcon />
            <span className="hidden sm:inline">Download again</span>
          </Button>
        ) : null}
        {job.status === "queued" || job.status === "running" ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Cancel export"
            title="Cancel export"
            className="size-9 shrink-0"
            onClick={onCancel}
          >
            <XIcon />
          </Button>
        ) : null}
      </div>
      {job.status === "running" || job.status === "done" ? (
        <div
          role="progressbar"
          aria-label={`${formatLabel(job.format)} export progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
    </li>
  );
}
