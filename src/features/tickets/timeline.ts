import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
} from "./constants";

/** Names the timeline needs, looked up by id. Anything missing was deleted. */
export type TimelineNames = {
  people: Map<string, string>;
  categories: Map<string, string>;
  tags: Map<string, string>;
};

type EventLike = { event: string; fromValue: string | null; toValue: string | null };

const statusLabel = (value: string | null) =>
  value && value in STATUS_LABELS ? STATUS_LABELS[value as TicketStatus] : "unknown";
const priorityLabel = (value: string | null) =>
  value && value in PRIORITY_LABELS ? PRIORITY_LABELS[value as TicketPriority] : "unknown";

export function personName(names: TimelineNames, id: string | null): string {
  if (!id) return "Someone";
  return names.people.get(id) ?? "A former teammate";
}

/** What happened, as the end of a sentence that starts with the person's name. */
export function describeEvent(event: EventLike, names: TimelineNames): string {
  const { fromValue: from, toValue: to } = event;
  switch (event.event) {
    case "created":
      return "created the ticket";
    case "status":
      return `changed the status from ${statusLabel(from)} to ${statusLabel(to)}`;
    case "priority":
      return `changed the priority from ${priorityLabel(from)} to ${priorityLabel(to)}`;
    case "category": {
      if (!to) return "removed the category";
      return `set the category to ${names.categories.get(to) ?? "a deleted category"}`;
    }
    case "assignee": {
      if (!to) return "unassigned the ticket";
      return `assigned the ticket to ${personName(names, to)}`;
    }
    case "subject":
      return `renamed the ticket to “${to ?? ""}”`;
    case "tag_added":
      return `added the tag ${to ? (names.tags.get(to) ?? "(deleted tag)") : "(deleted tag)"}`;
    case "tag_removed":
      return `removed the tag ${from ? (names.tags.get(from) ?? "(deleted tag)") : "(deleted tag)"}`;
    default:
      return "changed the ticket";
  }
}
