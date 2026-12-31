"use client";

import { X } from "lucide-react";
import { type FormEvent, useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runAction } from "@/lib/run-action";

import { addTag, removeTag } from "../actions";
import type { TagSummary } from "../queries";

/** The ticket's tags: remove one, or add one (new names create the tag). */
export function TicketTags({
  ticketId,
  tags,
  allTags,
}: {
  ticketId: string;
  tags: TagSummary[];
  allTags: TagSummary[];
}) {
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const listId = useId();
  const inputId = useId();
  const onTicket = new Set(tags.map((tag) => tag.id));

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    startTransition(async () => {
      const result = await runAction(() => addTag(ticketId, value));
      if (result?.ok) setName("");
    });
  }

  return (
    <div className="grid gap-2" aria-busy={pending}>
      {tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags on this ticket">
          {tags.map((tag) => (
            <li
              key={tag.id}
              className="inline-flex h-6 items-center gap-1.5 rounded-md border pr-0.5 pl-1.5 text-xs"
            >
              <span
                className="size-2 rounded-full bg-muted-foreground"
                style={tag.color ? { backgroundColor: tag.color } : undefined}
                aria-hidden="true"
              />
              {tag.name}
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await runAction(() => removeTag(ticketId, tag.id));
                  })
                }
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                aria-label={`Remove tag ${tag.name}`}
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No tags yet.</p>
      )}
      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Add a tag
        </label>
        <Input
          id={inputId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          list={listId}
          maxLength={40}
          placeholder="Add a tag"
          autoComplete="off"
        />
        <datalist id={listId}>
          {allTags
            .filter((tag) => !onTicket.has(tag.id))
            .map((tag) => (
              <option key={tag.id} value={tag.name} />
            ))}
        </datalist>
        <Button type="submit" variant="outline" disabled={pending || !name.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}
