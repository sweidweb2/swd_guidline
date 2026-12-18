import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Previous / Next links that keep the current filters (?q=&platform=). */
export function CrmPagination({
  basePath,
  params,
  page,
  totalPages,
  total,
  noun,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  totalPages: number;
  total: number;
  /** e.g. ["investor", "investors"]. */
  noun: [string, string];
}) {
  if (total === 0) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    if (p > 1) sp.set("page", String(p));
    else sp.delete("page");
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const link = (
    p: number,
    disabled: boolean,
    children: React.ReactNode,
    label: string,
  ) => (
    <Button
      variant="outline"
      size="sm"
      asChild
      className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
    >
      <Link
        href={href(p)}
        scroll={false}
        aria-label={label}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : undefined}
        className={disabled ? "pointer-events-none opacity-50" : undefined}
      >
        {children}
      </Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {totalPages} · {total} {total === 1 ? noun[0] : noun[1]}
      </p>
      <div className="flex items-center gap-2">
        {link(
          page - 1,
          page <= 1,
          <>
            <ChevronLeftIcon />
            <span className="sr-only sm:not-sr-only">Previous</span>
          </>,
          "Previous page",
        )}
        {link(
          page + 1,
          page >= totalPages,
          <>
            <span className="sr-only sm:not-sr-only">Next</span>
            <ChevronRightIcon />
          </>,
          "Next page",
        )}
      </div>
    </div>
  );
}
