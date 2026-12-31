import { z } from "zod";

import { TICKET_PRIORITIES, type TicketStatus } from "./constants";

// The inbox's state lives in the page address (?view=mine&priority=urgent), so
// views can be bookmarked and shared, and the back button works. Anything
// malformed in the address falls back to the default instead of erroring.

export const INBOX_VIEWS = ["all", "mine", "unassigned", "open", "pending", "resolved"] as const;
export type InboxView = (typeof INBOX_VIEWS)[number];

export const VIEW_LABELS: Record<InboxView, string> = {
  all: "All tickets",
  mine: "Assigned to me",
  unassigned: "Unassigned",
  open: "Open",
  pending: "Pending",
  resolved: "Resolved",
};

/** Which statuses each view shows. "Mine" and "Unassigned" are work still to do. */
export const VIEW_STATUSES: Record<InboxView, readonly TicketStatus[] | null> = {
  all: null,
  mine: ["open", "in_progress", "pending_customer"],
  unassigned: ["open", "in_progress", "pending_customer"],
  open: ["open", "in_progress"],
  pending: ["pending_customer"],
  resolved: ["resolved", "closed"],
};

export const INBOX_PAGE_SIZE = 25;

export const inboxFiltersSchema = z.object({
  view: z.enum(INBOX_VIEWS).catch("all"),
  q: z.string().trim().max(100).catch(""),
  priority: z.enum(TICKET_PRIORITIES).optional().catch(undefined),
  category: z.uuid().optional().catch(undefined),
  assignee: z
    .union([z.literal("none"), z.uuid()])
    .optional()
    .catch(undefined),
  tag: z.uuid().optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type InboxFilters = z.infer<typeof inboxFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;

export function parseInboxFilters(params: SearchParams): InboxFilters {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value || undefined;
  return inboxFiltersSchema.parse({
    view: first(params.view),
    q: first(params.q) ?? "",
    priority: first(params.priority),
    category: first(params.category),
    assignee: first(params.assignee),
    tag: first(params.tag),
    page: first(params.page),
  });
}

/** True when anything narrows the list beyond the chosen view. */
export function hasActiveFilters(filters: InboxFilters) {
  return Boolean(
    filters.q || filters.priority || filters.category || filters.assignee || filters.tag,
  );
}

/**
 * The inbox address for these filters with some changed. Defaults are left
 * out, and changing anything but the page goes back to page 1.
 */
export function inboxHref(
  base: string,
  filters: InboxFilters,
  changes: Partial<InboxFilters> = {},
): string {
  const next: InboxFilters = { ...filters, ...changes };
  if (!("page" in changes)) next.page = 1;

  const params = new URLSearchParams();
  if (next.view !== "all") params.set("view", next.view);
  if (next.q) params.set("q", next.q);
  if (next.priority) params.set("priority", next.priority);
  if (next.category) params.set("category", next.category);
  if (next.assignee) params.set("assignee", next.assignee);
  if (next.tag) params.set("tag", next.tag);
  if (next.page > 1) params.set("page", String(next.page));

  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** Search text that looks like a ticket number ("42" or "#42"). */
export function ticketNumberFromSearch(q: string): number | null {
  const match = /^#?(\d{1,9})$/.exec(q.trim());
  return match ? Number(match[1]) : null;
}

/** Escapes LIKE wildcards so a search for "50%" finds "50%", not "50 anything". */
export function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}
