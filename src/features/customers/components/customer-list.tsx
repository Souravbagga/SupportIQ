import Link from "next/link";

import { TagChip } from "@/features/tickets/components/ticket-badges";

export type CustomerListRow = {
  id: string;
  label: string;
  /** Shown under the name when the name isn't the email. */
  email: string | null;
  tickets: string;
  lastActivity: string;
  tags: { id: string; name: string; color: string | null }[];
};

/** Directory rows. Each row is one link to the customer's profile. */
export function CustomerList({ base, customers }: { base: string; customers: CustomerListRow[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {customers.map((customer) => (
        <li key={customer.id}>
          <Link
            href={`${base}/customers/${customer.id}`}
            className="grid gap-1 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset sm:grid-cols-[1fr_auto] sm:gap-x-4"
          >
            <span className="truncate text-sm font-medium text-foreground">{customer.label}</span>
            <span className="text-xs text-muted-foreground sm:text-right">
              {customer.lastActivity}
            </span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {customer.email ? <span className="mr-1 truncate">{customer.email}</span> : null}
              {customer.tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} color={tag.color} />
              ))}
            </span>
            <span className="text-xs text-muted-foreground sm:text-right">{customer.tickets}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
