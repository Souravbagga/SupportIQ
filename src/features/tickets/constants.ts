import type { Database } from "@/types/database";

// Labels and badge styles for ticket fields. Plain data, safe to use on the
// server and in the browser.

export type TicketStatus = Database["public"]["Enums"]["ticket_status"];
export type TicketPriority = Database["public"]["Enums"]["ticket_priority"];

type BadgeVariant = "info" | "warning" | "success" | "secondary" | "outline" | "destructive";

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "pending_customer",
  "resolved",
  "closed",
] as const satisfies readonly TicketStatus[];

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  pending_customer: "Pending customer",
  resolved: "Resolved",
  closed: "Closed",
};

export const STATUS_BADGES: Record<TicketStatus, BadgeVariant> = {
  open: "info",
  in_progress: "warning",
  pending_customer: "outline",
  resolved: "success",
  closed: "secondary",
};

/** Statuses where the work is finished; a reply or "Reopen" brings the ticket back. */
export const DONE_STATUSES: readonly TicketStatus[] = ["resolved", "closed"];

export const TICKET_PRIORITIES = [
  "urgent",
  "high",
  "normal",
  "low",
] as const satisfies readonly TicketPriority[];

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
  low: "Low",
};

export const PRIORITY_BADGES: Record<TicketPriority, BadgeVariant> = {
  urgent: "destructive",
  high: "warning",
  normal: "secondary",
  low: "outline",
};
