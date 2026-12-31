"use client";

import { X } from "lucide-react";
import { type FormEvent, useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/lib/run-action";

import type { TagSummary } from "../queries";

/**
 * Tags on a ticket or a customer: remove one, or add one (a new name creates
 * the tag). The page passes the Server Actions to call, already bound to the
 * ticket or customer, so this works for both.
 */
export function TagEditor({
  tags,
  allTags,
  listLabel,
  add,
  remove,
}: {
  tags: TagSummary[];
  allTags: TagSummary[];
  /** e.g. "Tags on this ticket", for screen readers. */
  listLabel: string;
  add: (name: string) => Promise<ActionResult>;
  remove: (tagId: string) => Promise<ActionResult>;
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
      const result = await runAction(() => add(value));
      if (result?.ok) setName("");
    });
  }

  return (
    <div className="grid gap-2" aria-busy={pending}>
      {tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={listLabel}>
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
                    await runAction(() => remove(tag.id));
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
