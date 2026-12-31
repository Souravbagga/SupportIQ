import Link from "next/link";

import { PriorityBadge, StatusBadge, TagChip } from "./ticket-badges";

export type TicketRow = {
  id: string;
  number: number;
  subject: string;
  status: Parameters<typeof StatusBadge>[0]["status"];
  priority: Parameters<typeof PriorityBadge>[0]["priority"];
  customer: string;
  assignee: string | null;
  lastActivity: string;
  tags: { id: string; name: string; color: string | null }[];
};

/** Inbox rows. Each row is one link to the ticket; badges and names are inside it. */
export function TicketList({ base, tickets }: { base: string; tickets: TicketRow[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link
            href={`${base}/tickets/${ticket.number}`}
            className="grid gap-1.5 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset sm:grid-cols-[1fr_auto] sm:gap-x-4"
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                #{ticket.number}
              </span>
              <span className="truncate text-sm font-medium text-foreground">{ticket.subject}</span>
            </span>
            <span className="text-xs text-muted-foreground sm:text-right">
              {ticket.lastActivity}
            </span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span className="mr-1 truncate">{ticket.customer}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {ticket.tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} color={tag.color} />
              ))}
            </span>
            <span className="text-xs text-muted-foreground sm:text-right">
              {ticket.assignee ?? "Unassigned"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
