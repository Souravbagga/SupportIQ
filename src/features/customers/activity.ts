import { describeEvent, personName, type TimelineNames } from "@/features/tickets/timeline";

type ActivityLike =
  | {
      kind: "event";
      event: string;
      fromValue: string | null;
      toValue: string | null;
      actorId: string | null;
    }
  | {
      kind: "message";
      type: "customer" | "agent" | "ai" | "internal_note" | "system";
      authorId: string | null;
    };

/**
 * One line of a customer's activity, e.g. "Avery Agent replied" or "Pat Lee
 * wrote". The ticket number is shown next to it, so it's not repeated here.
 */
export function describeActivity(
  item: ActivityLike,
  names: TimelineNames,
  customerName: string,
): string {
  if (item.kind === "event") {
    return `${personName(names, item.actorId)} ${describeEvent(item, names)}`;
  }
  switch (item.type) {
    case "customer":
      return `${customerName} wrote`;
    case "agent":
      return `${personName(names, item.authorId)} replied`;
    case "internal_note":
      return `${personName(names, item.authorId)} added an internal note`;
    case "ai":
      return "The AI assistant replied";
    case "system":
      return "A system message was added";
  }
}
