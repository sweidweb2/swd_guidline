"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { ListFilterIcon, SearchIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { CRM_SEARCH_MAX } from "@/constants/crm";

const ALL = "__all__";
const DEBOUNCE_MS = 300;

/**
 * Search + platform filter. Both live in the URL (?q=&platform=), so the
 * table, pagination and a refresh all agree; changing one goes to page 1.
 */
export function StartupInvestorFilters({ platforms }: { platforms: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const urlQ = params.get("q") ?? "";
  const platform = params.get("platform") ?? "";
  const [q, setQ] = useState(urlQ);
  const [syncedQ, setSyncedQ] = useState(urlQ);

  // Back/forward or "Clear" changed the URL: show its value.
  if (urlQ !== syncedQ) {
    setSyncedQ(urlQ);
    setQ(urlQ);
  }

  function push(next: { q?: string; platform?: string }) {
    const sp = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value);
      else sp.delete(key);
    }
    sp.delete("page");
    const qs = sp.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  // Debounced search while typing.
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const timer = window.setTimeout(() => push({ q: q.trim() }), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // push reads the latest params; only typing should restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = Boolean(urlQ || platform);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-sm">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search investors"
          placeholder="Search name, website, goal, note…"
          value={q}
          maxLength={CRM_SEARCH_MAX}
          onChange={(event) => setQ(event.target.value)}
          className="h-10 pl-9 sm:h-9"
        />
        {pending ? (
          <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
        ) : null}
      </div>

      <Select
        value={platform || ALL}
        onValueChange={(value) =>
          push({ platform: value === ALL ? "" : value })
        }
        disabled={platforms.length === 0 && !platform}
      >
        <SelectTrigger
          aria-label="Filter by referral platform"
          className="h-10 w-full *:data-[slot=select-value]:flex-1 sm:h-9 sm:w-52"
        >
          <ListFilterIcon className="text-muted-foreground" />
          <SelectValue>
            <span className="truncate">{platform || "All platforms"}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent position="popper" align="start" className="max-h-80">
          <SelectItem value={ALL}>All platforms</SelectItem>
          {platforms.map((p) => (
            <SelectItem key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {active ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setQ("");
            push({ q: "", platform: "" });
          }}
          className="h-10 justify-start text-muted-foreground sm:h-9"
        >
          <XIcon />
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
