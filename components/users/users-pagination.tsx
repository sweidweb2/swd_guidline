import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

type UsersPaginationProps = {
  page: number;
  totalPages: number;
  total: number;
};

export function UsersPagination({
  page,
  totalPages,
  total,
}: UsersPaginationProps) {
  if (total === 0) return null;

  const prevHref =
    page <= 2 ? ROUTES.users : `${ROUTES.users}?page=${page - 1}`;
  const nextHref = `${ROUTES.users}?page=${page + 1}`;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages} · {total} user{total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          asChild
          disabled={page <= 1}
          className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
        >
          <Link
            href={prevHref}
            aria-disabled={page <= 1}
            className={page <= 1 ? "pointer-events-none opacity-50" : undefined}
          >
            <ChevronLeftIcon />
            <span className="sr-only sm:not-sr-only">Previous</span>
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          asChild
          disabled={page >= totalPages}
          className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
        >
          <Link
            href={nextHref}
            aria-disabled={page >= totalPages}
            className={
              page >= totalPages ? "pointer-events-none opacity-50" : undefined
            }
          >
            <span className="sr-only sm:not-sr-only">Next</span>
            <ChevronRightIcon />
          </Link>
        </Button>
      </div>
    </div>
  );
}
