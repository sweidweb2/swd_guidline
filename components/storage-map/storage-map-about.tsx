"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, InfoIcon } from "lucide-react";
import { toast } from "sonner";

import { STORAGE_MAP_AGENT_PROMPT } from "@/components/storage-map/storage-map-prompt";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const HOW_IT_WORKS = [
  {
    title: "What it shows",
    body: "Every bucket in Supabase Storage, its folders and files as a tree. Each bucket and folder shows what it's for. Files are listed by name, date and size only — nothing is downloaded or previewed.",
  },
  {
    title: "Where the data comes from",
    body: "Two admin-only database functions (storage_map_buckets and storage_map_objects) read the storage tables. Anyone who isn't an admin is refused. They return names, sizes and dates, never file contents.",
  },
  {
    title: "Unused files",
    body: "A file is unused when no row in the database points at it (projects.image_path, inspiration_images.image_path, documents_resources.path, pricing_project_files.path or pricings.cover_image). These are leftovers, for example from an upload that was cancelled.",
  },
  {
    title: "Deleting",
    body: "Only unused files have a delete button. The server checks again that you're an admin, that nothing uses the file and that it isn't a fresh upload (under 10 minutes old), then removes it from Storage.",
  },
  {
    title: "Purposes",
    body: "Bucket and folder descriptions live in constants/storage-map.ts. A bucket or folder the app doesn't know about is flagged “Not described”.",
  },
];

/** (i) button: how the Storage map works, plus a reusable agent prompt. */
export function StorageMapAbout() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(STORAGE_MAP_AGENT_PROMPT);
      setCopied(true);
      toast.success("Prompt copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy — select the text and copy it instead");
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="About the Storage map"
          title="About the Storage map"
          className="size-8 text-muted-foreground hover:text-foreground"
        >
          <InfoIcon />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 pt-6 pb-4">
          <DialogTitle>About the Storage map</DialogTitle>
          <DialogDescription>
            How this page works, and a prompt to rebuild it in another project.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <dl className="grid gap-4">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.title}>
                <dt className="text-sm font-semibold text-foreground">
                  {item.title}
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">
              Agent prompt
            </h3>
            <Button type="button" variant="outline" size="sm" onClick={copy}>
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? "Copied" : "Copy prompt"}
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Paste it into a coding agent to build the same feature in any other
            project.
          </p>
          <pre className="mt-3 max-h-80 overflow-auto rounded-lg border bg-muted/50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">
            {STORAGE_MAP_AGENT_PROMPT}
          </pre>
        </div>
      </DialogContent>
    </Dialog>
  );
}
