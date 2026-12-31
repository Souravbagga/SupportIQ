import { Inbox, Plus, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { InboxToolbar } from "@/features/tickets/components/inbox-toolbar";
import { InboxViews } from "@/features/tickets/components/inbox-views";
import { TicketList } from "@/features/tickets/components/ticket-list";
import {
  hasActiveFilters,
  INBOX_PAGE_SIZE,
  type InboxFilters,
  inboxHref,
  parseInboxFilters,
  VIEW_LABELS,
} from "@/features/tickets/inbox";
import {
  getCategories,
  getInboxCounts,
  getInboxTickets,
  getTags,
} from "@/features/tickets/queries";
import { getMembers, requireWorkspace } from "@/features/workspaces/queries";
import { dateFormatter, timeAgo } from "@/lib/dates";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage({ params, searchParams }: PageProps<"/w/[slug]/inbox">) {
  return (
    <Suspense fallback={<InboxSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
        <InboxContent slug={slug} filters={parseInboxFilters(query)} />
      ))}
    </Suspense>
  );
}

async function InboxContent({ slug, filters }: { slug: string; filters: InboxFilters }) {
  const { user, workspace } = await requireWorkspace(slug, `/w/${slug}/inbox`);
  const base = `/w/${workspace.slug}`;
  const inbox = `${base}/inbox`;

  const [{ tickets, total }, counts, members, categories, tags] = await Promise.all([
    getInboxTickets(workspace.id, user.id, filters),
    getInboxCounts(workspace.id, user.id),
    getMembers(workspace.id),
    getCategories(workspace.id),
    getTags(workspace.id),
  ]);

  const names = new Map(members.map((member) => [member.user_id, member.full_name]));
  const formatDate = dateFormatter(workspace.timezone);
  const now = new Date();
  const firstShown = (filters.page - 1) * INBOX_PAGE_SIZE + 1;
  const lastShown = firstShown + tickets.length - 1;
  const nothingAtAll = counts.all === 0;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Inbox"
        description="Every customer conversation, shared by your team."
        actions={
          <Button asChild>
            <Link href={`${base}/tickets/new`}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              New ticket
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
        <InboxViews base={inbox} filters={filters} counts={counts} />

        <section className="grid min-w-0 content-start gap-4" aria-labelledby="inbox-list-heading">
          <h2 id="inbox-list-heading" className="sr-only">
            {VIEW_LABELS[filters.view]}
          </h2>

          {nothingAtAll ? null : (
            <InboxToolbar
              // A new address resets the form's fields to match it.
              key={inboxHref(inbox, filters)}
              base={inbox}
              filters={filters}
              members={members.map((member) => ({ id: member.user_id, name: member.full_name }))}
              categories={categories}
              tags={tags}
            />
          )}

          {nothingAtAll ? (
            <EmptyState
              icon={Inbox}
              title="No tickets yet"
              description="Tickets appear here when your team logs one with New ticket. Customers writing in through the chat widget is coming soon."
            />
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={hasActiveFilters(filters) ? "No tickets match" : "Nothing in this view"}
              description={
                hasActiveFilters(filters)
                  ? "Try other words or fewer filters."
                  : "Tickets show up here as their status or assignee changes."
              }
              action={
                hasActiveFilters(filters) ? (
                  <Button asChild variant="outline">
                    <Link href={inboxHref(inbox, { view: filters.view, q: "", page: 1 })}>
                      Clear search and filters
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                Showing {firstShown}–{lastShown} of {total}
              </p>
              <TicketList
                base={base}
                tickets={tickets.map((ticket) => ({
                  id: ticket.id,
                  number: ticket.number,
                  subject: ticket.subject,
                  status: ticket.status,
                  priority: ticket.priority,
                  customer: ticket.customerName ?? ticket.customerEmail ?? "Unknown customer",
                  assignee: ticket.assigneeId
                    ? (names.get(ticket.assigneeId) ?? "A teammate")
                    : null,
                  lastActivity: timeAgo(new Date(ticket.lastActivityAt), now, formatDate),
                  tags: ticket.tags,
                }))}
              />
              <Pagination
                previous={
                  filters.page > 1 ? inboxHref(inbox, filters, { page: filters.page - 1 }) : null
                }
                next={
                  lastShown < total ? inboxHref(inbox, filters, { page: filters.page + 1 }) : null
                }
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Pagination({ previous, next }: { previous: string | null; next: string | null }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Pages" className="flex justify-between gap-2">
      {previous ? (
        <Button asChild variant="outline" size="sm">
          <Link href={previous}>Previous</Link>
        </Button>
      ) : (
        <span />
      )}
      {next ? (
        <Button asChild variant="outline" size="sm">
          <Link href={next}>Next</Link>
        </Button>
      ) : null}
    </nav>
  );
}

function InboxSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading inbox">
      <Skeleton className="h-8 w-40" />
      <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  );
}
