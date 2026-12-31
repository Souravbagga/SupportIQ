import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";

export type TimelineEntry =
  | {
      kind: "message";
      id: string;
      type: "customer" | "agent" | "ai" | "internal_note" | "system";
      /** Who the message is from, as shown. */
      from: string;
      /** For a customer message typed in by an agent: that agent's name. */
      loggedBy?: string;
      body: string;
      time: string;
    }
  | { kind: "event"; id: string; text: string; time: string };

const MESSAGE_STYLES = {
  customer: "border bg-card",
  agent: "border border-primary/20 bg-primary/5",
  ai: "border border-info/20 bg-info/5",
  internal_note: "border border-warning/50 bg-warning/10",
  system: "border bg-muted",
} as const;

const MESSAGE_LABELS = {
  customer: "Customer",
  agent: "Reply",
  ai: "AI reply",
  internal_note: "Internal note",
  system: "System",
} as const;

/** The conversation and the ticket's history, oldest first. Message text is shown as plain text. */
export function TicketTimeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="grid gap-3" aria-label="Conversation and history">
      {entries.map((entry) =>
        entry.kind === "event" ? (
          <li key={entry.id} className="flex flex-wrap gap-x-2 px-1 text-xs text-muted-foreground">
            <span>{entry.text}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.time}</span>
          </li>
        ) : (
          <li key={entry.id}>
            <article
              className={cn("rounded-xl px-4 py-3", MESSAGE_STYLES[entry.type])}
              aria-label={`${MESSAGE_LABELS[entry.type]} from ${entry.from}, ${entry.time}`}
            >
              <header className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                <span className="text-sm font-medium text-foreground">{entry.from}</span>
                {entry.type === "internal_note" ? (
                  <span className="inline-flex items-center gap-1 font-medium text-warning-foreground">
                    <Lock className="size-3" aria-hidden="true" />
                    Internal note · only your team sees this
                  </span>
                ) : (
                  <span>{MESSAGE_LABELS[entry.type]}</span>
                )}
                <span aria-hidden="true">·</span>
                <span>{entry.time}</span>
                {entry.loggedBy ? <span>· logged by {entry.loggedBy}</span> : null}
              </header>
              <p className="text-sm break-words whitespace-pre-wrap text-foreground">
                {entry.body}
              </p>
            </article>
          </li>
        ),
      )}
    </ol>
  );
}
