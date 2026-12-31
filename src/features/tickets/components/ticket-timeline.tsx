import { Lock, Paperclip } from "lucide-react";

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
      /** Files on the message; each href downloads it through our own route. */
      attachments: { id: string; name: string; size: string; href: string }[];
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
              {entry.attachments.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Attached files">
                  {entry.attachments.map((file) => (
                    <li key={file.id} className="max-w-full">
                      <a
                        href={file.href}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs text-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                        aria-label={`Download ${file.name}, ${file.size}`}
                      >
                        <Paperclip
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="truncate">{file.name}</span>
                        <span className="shrink-0 text-muted-foreground">{file.size}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          </li>
        ),
      )}
    </ol>
  );
}
