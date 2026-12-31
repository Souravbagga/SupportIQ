import "server-only";

import { logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import type { TicketPriority, TicketStatus } from "./constants";
import {
  escapeLike,
  INBOX_PAGE_SIZE,
  INBOX_VIEWS,
  type InboxFilters,
  type InboxView,
  ticketNumberFromSearch,
  VIEW_STATUSES,
} from "./inbox";

// Reads use the signed-in user's Supabase client, so Row Level Security
// decides what comes back: only tickets of workspaces the user belongs to.
// Every query also names the workspace, so one page never mixes two of the
// user's workspaces.

type Client = Awaited<ReturnType<typeof createClient>>;

export type TagSummary = { id: string; name: string; color: string | null };
export type CategorySummary = { id: string; name: string };

export type InboxTicket = {
  id: string;
  number: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  lastActivityAt: string;
  tags: TagSummary[];
};

function fail(context: string, error: { code?: string; message?: string }): never {
  logDbError(`tickets.${context}`, error);
  throw new Error("Could not load tickets");
}

// Each search source returns at most this many matches. Together they stay
// well under the length limit of the request address that carries the ids.
const SEARCH_LIMIT_PER_SOURCE = 40;

/**
 * Conversations matching the search text: in the subject, the ticket number,
 * the customer's name or email, or any message. Each lookup is a separate,
 * parameterised query: the text is never pasted into a filter expression.
 */
async function searchConversationIds(
  supabase: Client,
  workspaceId: string,
  q: string,
): Promise<string[]> {
  const pattern = `%${escapeLike(q)}%`;
  const number = ticketNumberFromSearch(q);

  const [bySubject, byNumber, byName, byEmail, byMessage] = await Promise.all([
    supabase
      .from("tickets")
      .select("conversation_id")
      .eq("workspace_id", workspaceId)
      .ilike("subject", pattern)
      .order("created_at", { ascending: false })
      .limit(SEARCH_LIMIT_PER_SOURCE),
    number === null
      ? Promise.resolve({ data: [], error: null })
      : supabase
          .from("tickets")
          .select("conversation_id")
          .eq("workspace_id", workspaceId)
          .eq("number", number),
    supabase
      .from("customers")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("name", pattern)
      .limit(SEARCH_LIMIT_PER_SOURCE),
    supabase
      .from("customers")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("email", pattern)
      .limit(SEARCH_LIMIT_PER_SOURCE),
    supabase
      .from("messages")
      .select("conversation_id")
      .eq("workspace_id", workspaceId)
      .textSearch("search", q, { type: "websearch", config: "simple" })
      .order("created_at", { ascending: false })
      .limit(SEARCH_LIMIT_PER_SOURCE),
  ]);
  for (const [name, result] of Object.entries({
    bySubject,
    byNumber,
    byName,
    byEmail,
    byMessage,
  })) {
    if (result.error) fail(`search.${name}`, result.error);
  }

  const customerIds = [
    ...new Set([...(byName.data ?? []), ...(byEmail.data ?? [])].map((row) => row.id)),
  ];
  let byCustomer: { id: string }[] = [];
  if (customerIds.length > 0) {
    const { data, error } = await supabase
      .from("conversations")
      .select("id")
      .eq("workspace_id", workspaceId)
      .in("customer_id", customerIds)
      .order("last_message_at", { ascending: false })
      .limit(SEARCH_LIMIT_PER_SOURCE);
    if (error) fail("search.byCustomer", error);
    byCustomer = data;
  }

  return [
    ...new Set([
      ...(byNumber.data ?? []).map((row) => row.conversation_id),
      ...(bySubject.data ?? []).map((row) => row.conversation_id),
      ...byCustomer.map((row) => row.id),
      ...(byMessage.data ?? []).map((row) => row.conversation_id),
    ]),
  ];
}

/** One page of the inbox, most recent activity first. */
export async function getInboxTickets(
  workspaceId: string,
  userId: string,
  filters: InboxFilters,
): Promise<{ tickets: InboxTicket[]; total: number }> {
  const supabase = await createClient();

  let conversationIds: string[] | null = null;
  if (filters.q) {
    conversationIds = await searchConversationIds(supabase, workspaceId, filters.q);
    if (conversationIds.length === 0) return { tickets: [], total: 0 };
  }

  let query = supabase
    .from("tickets")
    .select(
      `id, number, subject, status, priority, assignee_id,
       conversation:conversations!inner(last_message_at, customer:customers!inner(name, email)),
       ticket_tags(tag:tags(id, name, color)),
       tag_filter:ticket_tags(tag_id)`,
      { count: "exact" },
    )
    .eq("workspace_id", workspaceId);

  const statuses = VIEW_STATUSES[filters.view];
  if (statuses) query = query.in("status", statuses);
  if (filters.view === "mine") query = query.eq("assignee_id", userId);
  if (filters.view === "unassigned") query = query.is("assignee_id", null);

  if (conversationIds) query = query.in("conversation_id", conversationIds);
  if (filters.priority) query = query.eq("priority", filters.priority);
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.assignee === "none") query = query.is("assignee_id", null);
  else if (filters.assignee) query = query.eq("assignee_id", filters.assignee);
  if (filters.tag) {
    // Keep only tickets that have this tag (the embedded rows must exist).
    query = query.eq("tag_filter.tag_id", filters.tag).not("tag_filter", "is", null);
  }

  const from = (filters.page - 1) * INBOX_PAGE_SIZE;
  const { data, error, count } = await query
    .order("conversation(last_message_at)", { ascending: false })
    .order("number", { ascending: false })
    .range(from, from + INBOX_PAGE_SIZE - 1);
  if (error) fail("getInboxTickets", error);

  return {
    total: count ?? 0,
    tickets: data.map((row) => ({
      id: row.id,
      number: row.number,
      subject: row.subject,
      status: row.status,
      priority: row.priority,
      assigneeId: row.assignee_id,
      customerName: row.conversation.customer.name,
      customerEmail: row.conversation.customer.email,
      lastActivityAt: row.conversation.last_message_at,
      tags: row.ticket_tags
        .flatMap(({ tag }) => (tag ? [tag] : []))
        .sort((a, b) => a.name.localeCompare(b.name)),
    })),
  };
}

/** How many tickets each inbox view holds, for the counts next to the view names. */
export async function getInboxCounts(
  workspaceId: string,
  userId: string,
): Promise<Record<InboxView, number>> {
  const supabase = await createClient();
  const results = await Promise.all(
    INBOX_VIEWS.map(async (view) => {
      let query = supabase
        .from("tickets")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);
      const statuses = VIEW_STATUSES[view];
      if (statuses) query = query.in("status", statuses);
      if (view === "mine") query = query.eq("assignee_id", userId);
      if (view === "unassigned") query = query.is("assignee_id", null);
      const { count, error } = await query;
      if (error) fail(`getInboxCounts.${view}`, error);
      return [view, count ?? 0] as const;
    }),
  );
  return Object.fromEntries(results) as Record<InboxView, number>;
}

export async function getTags(workspaceId: string): Promise<TagSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, color")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) fail("getTags", error);
  return data;
}

export async function getCategories(workspaceId: string): Promise<CategorySummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ticket_categories")
    .select("id, name")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) fail("getCategories", error);
  return data;
}

export type TicketDetail = {
  id: string;
  workspaceId: string;
  conversationId: string;
  number: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryId: string | null;
  assigneeId: string | null;
  createdAt: string;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  version: number;
  channel: "widget" | "manual";
  customer: { id: string; name: string | null; email: string | null; phone: string | null };
  tags: TagSummary[];
};

/** The ticket with this number in the workspace, or null (not found, or not visible to the user). */
export async function getTicketByNumber(
  workspaceId: string,
  number: number,
): Promise<TicketDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .select(
      `id, workspace_id, conversation_id, number, subject, status, priority, category_id,
       assignee_id, created_at, first_response_at, resolved_at, version,
       conversation:conversations!inner(channel, customer:customers!inner(id, name, email, phone)),
       ticket_tags(tag:tags(id, name, color))`,
    )
    .eq("workspace_id", workspaceId)
    .eq("number", number)
    .maybeSingle();
  if (error) fail("getTicketByNumber", error);
  if (!data) return null;

  return {
    id: data.id,
    workspaceId: data.workspace_id,
    conversationId: data.conversation_id,
    number: data.number,
    subject: data.subject,
    status: data.status,
    priority: data.priority,
    categoryId: data.category_id,
    assigneeId: data.assignee_id,
    createdAt: data.created_at,
    firstResponseAt: data.first_response_at,
    resolvedAt: data.resolved_at,
    version: data.version,
    channel: data.conversation.channel,
    customer: data.conversation.customer,
    tags: data.ticket_tags
      .flatMap(({ tag }) => (tag ? [tag] : []))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export type TimelineMessage = {
  kind: "message";
  id: string;
  type: "customer" | "agent" | "ai" | "internal_note" | "system";
  body: string;
  authorId: string | null;
  createdAt: string;
  attachments: AttachmentSummary[];
};

export type AttachmentSummary = { id: string; fileName: string; sizeBytes: number };

export type TimelineEvent = {
  kind: "event";
  id: string;
  event: string;
  fromValue: string | null;
  toValue: string | null;
  actorId: string | null;
  createdAt: string;
};

export type TimelineItem = TimelineMessage | TimelineEvent;

// A long conversation shows its most recent items; older ones aren't loaded.
const TIMELINE_LIMIT = 300;

/** Messages and history of a ticket, oldest first. */
export async function getTicketTimeline(ticket: {
  id: string;
  conversationId: string;
  workspaceId: string;
}): Promise<{ items: TimelineItem[]; truncated: boolean }> {
  const supabase = await createClient();
  const [messages, events] = await Promise.all([
    supabase
      .from("messages")
      .select(
        "id, type, body, author_user_id, created_at, attachments(id, file_name, size_bytes, created_at)",
      )
      .eq("workspace_id", ticket.workspaceId)
      .eq("conversation_id", ticket.conversationId)
      .order("created_at", { ascending: false })
      .limit(TIMELINE_LIMIT),
    supabase
      .from("ticket_events")
      .select("id, kind, from_value, to_value, actor_user_id, created_at")
      .eq("workspace_id", ticket.workspaceId)
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false })
      .limit(TIMELINE_LIMIT),
  ]);
  if (messages.error) fail("getTicketTimeline.messages", messages.error);
  if (events.error) fail("getTicketTimeline.events", events.error);

  const items: TimelineItem[] = [
    ...messages.data.map((row) => ({
      kind: "message" as const,
      id: row.id,
      type: row.type,
      body: row.body,
      authorId: row.author_user_id,
      createdAt: row.created_at,
      attachments: row.attachments
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((file) => ({ id: file.id, fileName: file.file_name, sizeBytes: file.size_bytes })),
    })),
    ...events.data.map((row) => ({
      kind: "event" as const,
      id: row.id,
      event: row.kind,
      fromValue: row.from_value,
      toValue: row.to_value,
      actorId: row.actor_user_id,
      createdAt: row.created_at,
    })),
  ];
  // Oldest first; at the same moment, a change comes after the message it followed.
  items.sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) ||
      (a.kind === b.kind ? 0 : a.kind === "message" ? -1 : 1),
  );
  const truncated =
    messages.data.length === TIMELINE_LIMIT || events.data.length === TIMELINE_LIMIT;
  return { items: truncated ? items.slice(-TIMELINE_LIMIT) : items, truncated };
}

/** The customer's other tickets, newest first. */
export async function getCustomerTickets(
  workspaceId: string,
  customerId: string,
  exceptTicketId: string,
): Promise<{ number: number; subject: string; status: TicketStatus }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .select("number, subject, status, conversation:conversations!inner(customer_id)")
    .eq("workspace_id", workspaceId)
    .eq("conversation.customer_id", customerId)
    .neq("id", exceptTicketId)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) fail("getCustomerTickets", error);
  return data.map(({ number, subject, status }) => ({ number, subject, status }));
}
