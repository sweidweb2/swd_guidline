import { Fragment } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

export type Crumb = { label: string; href?: string };

/** Breadcrumb trail for portal pages; the last crumb is the current page. */
export function PageBreadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${item.label}-${i}`}>
              <li className="min-w-0">
                {last || !item.href ? (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={
                      last ? "truncate font-medium text-foreground" : "truncate"
                    }
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="truncate rounded-sm transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
              {last ? null : (
                <li aria-hidden className="shrink-0">
                  <ChevronRightIcon className="size-3.5" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
