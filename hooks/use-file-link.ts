"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

export type FileLinkMode = "open" | "download";

type LinkResult =
  | { status: "success"; url: string }
  | { status: "error" | "validation_error"; message: string };

/**
 * Opens or downloads a private file through a short-lived signed URL.
 * `getUrl` is the server action that signs it; `busy` is `<id>:<mode>` while
 * a link is being made.
 */
export function useFileLink(
  getUrl: (id: string, mode: FileLinkMode) => Promise<LinkResult>,
) {
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function go(file: { id: string }, mode: FileLinkMode) {
    // Open the tab now (inside the click) so popup blockers allow it.
    const tab = mode === "open" ? window.open("", "_blank") : null;
    setBusy(`${file.id}:${mode}`);
    startTransition(async () => {
      const result = await getUrl(file.id, mode);
      setBusy(null);
      if (result.status !== "success") {
        tab?.close();
        toast.error(result.message);
        return;
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = result.url;
      } else {
        const a = document.createElement("a");
        a.href = result.url;
        a.rel = "noopener";
        document.body.append(a);
        a.click();
        a.remove();
      }
    });
  }

  return { busy, go };
}
