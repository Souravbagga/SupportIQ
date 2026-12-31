import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
  PRIORITY_BADGES,
  PRIORITY_LABELS,
  STATUS_BADGES,
  STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
} from "../constants";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Badge variant={STATUS_BADGES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <Badge variant={PRIORITY_BADGES[priority]}>
      <span className="sr-only">Priority: </span>
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}

/** A tag: its name, with its colour as a small dot (the text carries the meaning). */
export function TagChip({
  name,
  color,
  className,
}: {
  name: string;
  color: string | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-md border px-1.5 text-xs text-foreground",
        className,
      )}
    >
      <span
        className="size-2 shrink-0 rounded-full bg-muted-foreground"
        style={color ? { backgroundColor: color } : undefined}
        aria-hidden="true"
      />
      {name}
    </span>
  );
}
