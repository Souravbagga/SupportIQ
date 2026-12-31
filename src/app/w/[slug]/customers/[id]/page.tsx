import { ArrowLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { describeActivity } from "@/features/customers/activity";
import { addCustomerTag, removeCustomerTag, updateCustomer } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { DeleteCustomerButton } from "@/features/customers/components/delete-customer-button";
import { customerLabel } from "@/features/customers/directory";
import {
  ACTIVITY_LIMIT,
  CUSTOMER_TICKETS_LIMIT,
  getCustomer,
  getCustomerActivity,
  getTicketsOfCustomer,
} from "@/features/customers/queries";
import { customerIdSchema } from "@/features/customers/schemas";
import { TagEditor } from "@/features/tickets/components/tag-editor";
import { StatusBadge } from "@/features/tickets/components/ticket-badges";
import { getCategories, getTags } from "@/features/tickets/queries";
import type { TimelineNames } from "@/features/tickets/timeline";
import { getMembers, requireWorkspace } from "@/features/workspaces/queries";
import { canManageWorkspace } from "@/features/workspaces/roles";
import { dateFormatter, dateTimeFormatter, timeAgo } from "@/lib/dates";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/w/[slug]/customers/[id]">) {
  return (
    <Suspense fallback={<CustomerSkeleton />}>
      {params.then(({ slug, id }) => (
        <Customer slug={slug} id={id} />
      ))}
    </Suspense>
  );
}

async function Customer({ slug, id }: { slug: string; id: string }) {
  const { workspace, role } = await requireWorkspace(slug, `/w/${slug}/customers/${id}`);
  if (!customerIdSchema.safeParse(id).success) notFound();
  const [customer, tickets, allTags, members, categories] = await Promise.all([
    getCustomer(workspace.id, id),
    getTicketsOfCustomer(workspace.id, id),
    getTags(workspace.id),
    getMembers(workspace.id),
    getCategories(workspace.id),
  ]);
  if (!customer) notFound();
  const activity = await getCustomerActivity(
    workspace.id,
    tickets.map((ticket) => ticket.id),
  );

  const base = `/w/${workspace.slug}`;
  const label = customerLabel(customer);
  const names: TimelineNames = {
    people: new Map(members.map((member) => [member.user_id, member.full_name])),
    categories: new Map(categories.map((category) => [category.id, category.name])),
    tags: new Map(allTags.map((tag) => [tag.id, tag.name])),
  };
  const numbers = new Map(tickets.map((ticket) => [ticket.id, ticket.number]));
  const formatDate = dateFormatter(workspace.timezone);
  const formatTime = dateTimeFormatter(workspace.timezone);
  const now = new Date();

  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <Link
          href={`${base}/customers`}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Customers
        </Link>
        <PageHeader
          title={label}
          description={
            <>
              {customer.name && customer.email ? `${customer.email} · ` : null}
              Customer since {formatDate(new Date(customer.createdAt))}
            </>
          }
          actions={
            <Button asChild>
              <Link href={`${base}/tickets/new?customer=${customer.id}`}>
                <Plus data-icon="inline-start" aria-hidden="true" />
                New ticket
              </Link>
            </Button>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="grid min-w-0 content-start gap-6">
          <section className="grid gap-3" aria-labelledby="customer-tickets-heading">
            <h2 id="customer-tickets-heading" className="text-sm font-semibold text-foreground">
              Tickets ({customer.ticketCount})
            </h2>
            {tickets.length > 0 ? (
              <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <Link
                      href={`${base}/tickets/${ticket.number}`}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <span className="flex min-w-0 flex-1 items-baseline gap-2">
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          #{ticket.number}
                        </span>
                        <span className="truncate text-sm font-medium text-foreground">
                          {ticket.subject}
                        </span>
                      </span>
                      <StatusBadge status={ticket.status} />
                      <span className="text-xs text-muted-foreground">
                        {timeAgo(new Date(ticket.lastActivityAt), now, formatDate)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                No tickets yet. Use New ticket to log one for them.
              </p>
            )}
            {customer.ticketCount > CUSTOMER_TICKETS_LIMIT ? (
              <p className="text-xs text-muted-foreground">
                Showing their {CUSTOMER_TICKETS_LIMIT} most recent tickets.
              </p>
            ) : null}
          </section>

          <section className="grid gap-3" aria-labelledby="customer-activity-heading">
            <h2 id="customer-activity-heading" className="text-sm font-semibold text-foreground">
              Activity
            </h2>
            {activity.length > 0 ? (
              <ol
                className="grid gap-2 rounded-xl border bg-card px-4 py-3"
                aria-label="Activity, newest first"
              >
                {activity.map((item) => {
                  const number = numbers.get(item.ticketId);
                  return (
                    <li
                      key={`${item.kind}-${item.id}`}
                      className="flex flex-wrap items-baseline gap-x-2 text-sm"
                    >
                      {number ? (
                        <Link
                          href={`${base}/tickets/${number}`}
                          className="text-xs text-muted-foreground tabular-nums hover:text-foreground hover:underline"
                        >
                          #{number}
                        </Link>
                      ) : null}
                      <span className="text-foreground">
                        {describeActivity(item, names, label)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(new Date(item.createdAt))}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing has happened yet.</p>
            )}
            {activity.length === ACTIVITY_LIMIT ? (
              <p className="text-xs text-muted-foreground">
                Showing the {ACTIVITY_LIMIT} most recent items. Each ticket has its full history.
              </p>
            ) : null}
          </section>
        </div>

        <aside className="grid content-start gap-4" aria-label="Customer details">
          <Card size="sm">
            <CardHeader>
              <CardTitle>
                <h2>Details</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CustomerForm
                // Fresh values after a save or a teammate's change.
                key={customer.updatedAt}
                defaults={{
                  name: customer.name ?? "",
                  email: customer.email ?? "",
                  phone: customer.phone ?? "",
                  notes: customer.notes ?? "",
                }}
                submitLabel="Save changes"
                action={updateCustomer.bind(null, customer.id)}
              />
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>
                <h2>Tags</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TagEditor
                tags={customer.tags}
                allTags={allTags}
                listLabel="Tags on this customer"
                add={addCustomerTag.bind(null, customer.id)}
                remove={removeCustomerTag.bind(null, customer.id)}
              />
            </CardContent>
          </Card>

          {canManageWorkspace(role) ? (
            <Card size="sm">
              <CardHeader>
                <CardTitle>
                  <h2>Delete customer</h2>
                </CardTitle>
                <CardDescription>
                  For privacy requests: removes them and all their tickets.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DeleteCustomerButton
                  customerId={customer.id}
                  label={label}
                  ticketCount={customer.ticketCount}
                />
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function CustomerSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading customer">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </div>
  );
}
