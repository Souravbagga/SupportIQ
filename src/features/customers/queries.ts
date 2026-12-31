import "server-only";

import type { TicketStatus } from "@/features/tickets/constants";
import { escapeLike } from "@/features/tickets/inbox";
import type { TagSummary } from "@/features/tickets/queries";
import { logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { CUSTOMERS_PAGE_SIZE, type CustomerFilters } from "./directory";

// Reads use the signed-in user's client, so Row Level Security limits them to
// the user's workspaces; each also names the workspace it's for.

type Client = Awaited<ReturnType<typeof createClient>>;

function fail(context: string, error: { code?: string; message?: string }): never {
  logDbError(`customers.${context}`, error);
  throw new Error("Couldn't load customers. Try again in a moment.");
}

const sortTags = (rows: { tag: TagSummary | null }[]) =>
  rows.flatMap(({ tag }) => (tag ? [tag] : [])).sort((a, b) => a.name.localeCompare(b.name));

// A search looks at up to this many name matches and this many email matches.
const SEARCH_LIMIT_PER_FIELD = 200;

/**
 * Customers whose name or email contains the text. Two parameterised
 * lookups: the text is never pasted into a filter expression.
 */
async function searchCustomerIds(supabase: Client, workspaceId: string, q: string) {
  const pattern = `%${escapeLike(q)}%`;
  const [byName, byEmail] = await Promise.all([
    supabase
      .from("customers")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("name", pattern)
      .limit(SEARCH_LIMIT_PER_FIELD),
    supabase
      .from("customers")
      .select("id")
      .eq("workspace_id", workspaceId)
      .ilike("email", pattern)
      .limit(SEARCH_LIMIT_PER_FIELD),
  ]);
  if (byName.error) fail("search.name", byName.error);
  if (byEmail.error) fail("search.email", byEmail.error);
  return [...new Set([...byName.data, ...byEmail.data].map((row) => row.id))];
}

export type CustomerRow = {
  id: string;
  name: string | null;
  email: string | null;
  ticketCount: number;
  lastActivityAt: string | null;
  createdAt: string;
  tags: TagSummary[];
};

/** One page of the customer directory, newest customers first. */
export async function getCustomers(
  workspaceId: string,
  filters: CustomerFilters,
): Promise<{ customers: CustomerRow[]; total: number }> {
  const supabase = await createClient();

  let ids: string[] | null = null;
  if (filters.q) {
    ids = await searchCustomerIds(supabase, workspaceId, filters.q);
    if (ids.length === 0) return { customers: [], total: 0 };
  }

  // Each customer has one conversation per ticket, so counting conversations
  // counts tickets. "latest" is the same list, newest first, cut to one row.
  let query = supabase
    .from("customers")
    .select(
      `id, name, email, created_at,
       customer_tags(tag:tags(id, name, color)),
       tag_filter:customer_tags(tag_id),
       conversations(count),
       latest:conversations(last_message_at)`,
      { count: "exact" },
    )
    .eq("workspace_id", workspaceId);
  if (ids) query = query.in("id", ids);
  if (filters.tag) {
    // Keep only customers with this tag (the embedded rows must exist).
    query = query.eq("tag_filter.tag_id", filters.tag).not("tag_filter", "is", null);
  }

  const from = (filters.page - 1) * CUSTOMERS_PAGE_SIZE;
  const { data, error, count } = await query
    .order("last_message_at", { referencedTable: "latest", ascending: false })
    .limit(1, { referencedTable: "latest" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + CUSTOMERS_PAGE_SIZE - 1);
  if (error) fail("getCustomers", error);

  return {
    total: count ?? 0,
    customers: data.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      ticketCount: row.conversations[0]?.count ?? 0,
      lastActivityAt: row.latest[0]?.last_message_at ?? null,
      createdAt: row.created_at,
      tags: sortTags(row.customer_tags),
    })),
  };
}

export type CustomerProfile = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  ticketCount: number;
  tags: TagSummary[];
};

export async function getCustomer(
  workspaceId: string,
  customerId: string,
): Promise<CustomerProfile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select(
      "id, name, email, phone, notes, created_at, updated_at, conversations(count), customer_tags(tag:tags(id, name, color))",
    )
    .eq("workspace_id", workspaceId)
    .eq("id", customerId)
    .maybeSingle();
  if (error) fail("getCustomer", error);
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    notes: data.notes,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    // One conversation per ticket, so this counts all their tickets.
    ticketCount: data.conversations[0]?.count ?? 0,
    tags: sortTags(data.customer_tags),
  };
}

export type CustomerTicket = {
  id: string;
  number: number;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  lastActivityAt: string;
};

// A profile shows this many of the customer's most recent tickets.
export const CUSTOMER_TICKETS_LIMIT = 50;

/** The customer's tickets, most recent activity first. */
export async function getTicketsOfCustomer(
  workspaceId: string,
  customerId: string,
): Promise<CustomerTicket[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .select(
      "id, number, subject, status, created_at, conversation:conversations!inner(customer_id, last_message_at)",
    )
    .eq("workspace_id", workspaceId)
    .eq("conversation.customer_id", customerId)
    .order("conversation(last_message_at)", { ascending: false })
    .limit(CUSTOMER_TICKETS_LIMIT);
  if (error) fail("getTicketsOfCustomer", error);
  return data.map((row) => ({
    id: row.id,
    number: row.number,
    subject: row.subject,
    status: row.status,
    createdAt: row.created_at,
    lastActivityAt: row.conversation.last_message_at,
  }));
}

export type CustomerActivity =
  | {
      kind: "event";
      id: string;
      ticketId: string;
      event: string;
      fromValue: string | null;
      toValue: string | null;
      actorId: string | null;
      createdAt: string;
    }
  | {
      kind: "message";
      id: string;
      ticketId: string;
      type: "customer" | "agent" | "ai" | "internal_note" | "system";
      authorId: string | null;
      createdAt: string;
    };

// The activity list shows this many of the most recent items.
export const ACTIVITY_LIMIT = 30;

/**
 * What happened across the customer's tickets, newest first: tickets opened,
 * status changes, and who wrote. Tag and field edits stay on each ticket's
 * own history, to keep this list about the customer.
 */
export async function getCustomerActivity(
  workspaceId: string,
  ticketIds: string[],
): Promise<CustomerActivity[]> {
  if (ticketIds.length === 0) return [];
  const supabase = await createClient();

  const [events, conversations] = await Promise.all([
    supabase
      .from("ticket_events")
      .select("id, ticket_id, kind, from_value, to_value, actor_user_id, created_at")
      .eq("workspace_id", workspaceId)
      .in("ticket_id", ticketIds)
      .in("kind", ["created", "status"])
      .order("created_at", { ascending: false })
      .limit(ACTIVITY_LIMIT),
    supabase
      .from("tickets")
      .select("id, conversation_id")
      .eq("workspace_id", workspaceId)
      .in("id", ticketIds),
  ]);
  if (events.error) fail("getCustomerActivity.events", events.error);
  if (conversations.error) fail("getCustomerActivity.tickets", conversations.error);

  const ticketByConversation = new Map(
    conversations.data.map((row) => [row.conversation_id, row.id]),
  );
  const messages = await supabase
    .from("messages")
    .select("id, conversation_id, type, author_user_id, created_at")
    .eq("workspace_id", workspaceId)
    .in("conversation_id", [...ticketByConversation.keys()])
    .neq("type", "system")
    .order("created_at", { ascending: false })
    .limit(ACTIVITY_LIMIT);
  if (messages.error) fail("getCustomerActivity.messages", messages.error);

  const items: CustomerActivity[] = [
    ...events.data.map((row) => ({
      kind: "event" as const,
      id: row.id,
      ticketId: row.ticket_id,
      event: row.kind,
      fromValue: row.from_value,
      toValue: row.to_value,
      actorId: row.actor_user_id,
      createdAt: row.created_at,
    })),
    ...messages.data.flatMap((row) => {
      const ticketId = ticketByConversation.get(row.conversation_id);
      return ticketId
        ? [
            {
              kind: "message" as const,
              id: row.id,
              ticketId,
              type: row.type,
              authorId: row.author_user_id,
              createdAt: row.created_at,
            },
          ]
        : [];
    }),
  ];
  // Newest first; at the same moment, a change comes before the message it followed.
  items.sort(
    (a, b) =>
      b.createdAt.localeCompare(a.createdAt) ||
      (a.kind === b.kind ? 0 : a.kind === "event" ? -1 : 1),
  );
  return items.slice(0, ACTIVITY_LIMIT);
}
