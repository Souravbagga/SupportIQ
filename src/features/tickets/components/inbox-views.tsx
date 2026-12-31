import Link from "next/link";

import { cn } from "@/lib/utils";

import { INBOX_VIEWS, type InboxFilters, type InboxView, inboxHref, VIEW_LABELS } from "../inbox";

/** The list of inbox views with their ticket counts. A row of tabs on small screens. */
export function InboxViews({
  base,
  filters,
  counts,
}: {
  base: string;
  filters: InboxFilters;
  counts: Record<InboxView, number>;
}) {
  return (
    <nav aria-label="Inbox views" className="-mx-1 overflow-x-auto lg:mx-0 lg:overflow-visible">
      <ul className="flex gap-1 px-1 lg:flex-col lg:px-0">
        {INBOX_VIEWS.map((view) => {
          const current = filters.view === view;
          return (
            <li key={view} className="shrink-0">
              <Link
                href={inboxHref(base, filters, { view })}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center justify-between gap-3 rounded-lg px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  current && "bg-muted font-medium text-foreground",
                )}
              >
                {VIEW_LABELS[view]}
                <span className="text-xs tabular-nums">{counts[view]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
