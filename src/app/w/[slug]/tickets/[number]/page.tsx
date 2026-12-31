import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { addTag, removeTag } from "@/features/tickets/actions";
import { ReplyComposer } from "@/features/tickets/components/reply-composer";
import { StatusBadge } from "@/features/tickets/components/ticket-badges";
import { TicketProperties } from "@/features/tickets/components/ticket-properties";
import { TagEditor } from "@/features/tickets/components/tag-editor";
import { formatFileSize } from "@/features/tickets/attachments";
import { type TimelineEntry, TicketTimeline } from "@/features/tickets/components/ticket-timeline";
import {
  getCategories,
  getCustomerTickets,
  getTags,
  getTicketByNumber,
  getTicketTimeline,
} from "@/features/tickets/queries";
import { describeEvent, personName, type TimelineNames } from "@/features/tickets/timeline";
import { getMembers, requireWorkspace } from "@/features/workspaces/queries";
import { dateTimeFormatter } from "@/lib/dates";

export const metadata: Metadata = { title: "Ticket" };

export default function TicketPage({ params }: PageProps<"/w/[slug]/tickets/[number]">) {
  return (
    <Suspense fallback={<TicketSkeleton />}>
      {params.then(({ slug, number }) => (
        <Ticket slug={slug} number={number} />
      ))}
    </Suspense>
  );
}

async function Ticket({ slug, number }: { slug: string; number: string }) {
  const { workspace } = await requireWorkspace(slug, `/w/${slug}/tickets/${number}`);
  if (!/^\d{1,9}$/.test(number)) notFound();
  const ticket = await getTicketByNumber(workspace.id, Number(number));
  if (!ticket) notFound();

  const base = `/w/${workspace.slug}`;
  const [timeline, members, categories, allTags, otherTickets] = await Promise.all([
    getTicketTimeline(ticket),
    getMembers(workspace.id),
    getCategories(workspace.id),
    getTags(workspace.id),
    getCustomerTickets(workspace.id, ticket.customer.id, ticket.id),
  ]);

  const names: TimelineNames = {
    people: new Map(members.map((member) => [member.user_id, member.full_name])),
    categories: new Map(categories.map((category) => [category.id, category.name])),
    tags: new Map(allTags.map((tag) => [tag.id, tag.name])),
  };
  const customerName = ticket.customer.name ?? ticket.customer.email ?? "Customer";
  const formatTime = dateTimeFormatter(workspace.timezone);

  const entries: TimelineEntry[] = timeline.items.map((item) => {
    const time = formatTime(new Date(item.createdAt));
    if (item.kind === "event") {
      return {
        kind: "event",
        id: item.id,
        text: `${personName(names, item.actorId)} ${describeEvent(item, names)}`,
        time,
      };
    }
    const fromCustomer = item.type === "customer";
    return {
      kind: "message",
      id: item.id,
      type: item.type,
      from: fromCustomer ? customerName : personName(names, item.authorId),
      // A customer message with an author was typed in by that agent.
      ...(fromCustomer && item.authorId ? { loggedBy: personName(names, item.authorId) } : {}),
      body: item.body,
      time,
      attachments: item.attachments.map((file) => ({
        id: file.id,
        name: file.fileName,
        size: formatFileSize(file.sizeBytes),
        href: `${base}/attachments/${file.id}`,
      })),
    };
  });

  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        <Link
          href={`${base}/inbox`}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Inbox
        </Link>
        <PageHeader
          title={`#${ticket.number} ${ticket.subject}`}
          description={
            <span className="inline-flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} />
              <span>
                {ticket.channel === "manual" ? "Logged by the team" : "From the chat widget"} ·
                opened {formatTime(new Date(ticket.createdAt))}
              </span>
            </span>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <section
          className="grid min-w-0 content-start gap-4"
          aria-labelledby="conversation-heading"
        >
          <h2 id="conversation-heading" className="sr-only">
            Conversation
          </h2>
          {timeline.truncated ? (
            <p className="text-sm text-muted-foreground">
              This is a long conversation: only the most recent messages and changes are shown.
            </p>
          ) : null}
          <TicketTimeline entries={entries} />
          <ReplyComposer ticketId={ticket.id} />
        </section>

        <aside className="grid content-start gap-4" aria-label="Ticket details">
          <Card size="sm">
            <CardHeader>
              <CardTitle>
                <h2>Details</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TicketProperties
                key={ticket.version}
                ticketId={ticket.id}
                version={ticket.version}
                initial={{
                  status: ticket.status,
                  priority: ticket.priority,
                  categoryId: ticket.categoryId ?? "",
                  assigneeId: ticket.assigneeId ?? "",
                }}
                members={members.map((member) => ({ id: member.user_id, name: member.full_name }))}
                categories={categories}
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
                tags={ticket.tags}
                allTags={allTags}
                listLabel="Tags on this ticket"
                add={addTag.bind(null, ticket.id)}
                remove={removeTag.bind(null, ticket.id)}
              />
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>
                <h2>Customer</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <dl className="grid gap-1">
                <dt className="sr-only">Name</dt>
                <dd className="font-medium text-foreground">
                  {ticket.customer.name ?? "No name given"}
                </dd>
                <dt className="sr-only">Email</dt>
                <dd className="break-all text-muted-foreground">
                  {ticket.customer.email ?? "No email given"}
                </dd>
                {ticket.customer.phone ? (
                  <>
                    <dt className="sr-only">Phone</dt>
                    <dd className="text-muted-foreground">{ticket.customer.phone}</dd>
                  </>
                ) : null}
              </dl>
              <Link
                href={`${base}/customers/${ticket.customer.id}`}
                className="w-fit text-primary underline-offset-4 hover:underline"
              >
                View profile
              </Link>
              <div className="grid gap-1.5">
                <h3 className="text-xs font-medium text-muted-foreground">Other tickets</h3>
                {otherTickets.length > 0 ? (
                  <ul className="grid gap-1">
                    {otherTickets.map((other) => (
                      <li key={other.number}>
                        <Link
                          href={`${base}/tickets/${other.number}`}
                          className="flex items-baseline gap-2 rounded text-foreground hover:underline"
                        >
                          <span className="text-xs text-muted-foreground">#{other.number}</span>
                          <span className="truncate">{other.subject}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">None.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function TicketSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading ticket">
      <Skeleton className="h-8 w-80" />
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}
