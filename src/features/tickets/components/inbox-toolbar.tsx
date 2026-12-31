"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

import { PRIORITY_LABELS, TICKET_PRIORITIES } from "../constants";
import { hasActiveFilters, type InboxFilters, inboxHref, inboxFiltersSchema } from "../inbox";

type Option = { id: string; name: string };

/**
 * Search and filters. It's a plain GET form, so it works before JavaScript
 * loads; once it has, changes go through the router with a tidy address.
 */
export function InboxToolbar({
  base,
  filters,
  members,
  categories,
  tags,
}: {
  base: string;
  filters: InboxFilters;
  members: Option[];
  categories: Option[];
  tags: Option[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form));
    const next = inboxFiltersSchema.parse({ ...data, view: filters.view, page: 1 });
    startTransition(() => router.push(inboxHref(base, next)));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(event.currentTarget);
  }

  return (
    <form
      method="get"
      action={base}
      role="search"
      aria-label="Search and filter tickets"
      onSubmit={onSubmit}
      onChange={(event) => {
        // Filters apply as soon as one is picked; the search box waits for Enter.
        if (event.target instanceof HTMLSelectElement) go(event.currentTarget);
      }}
      className="grid gap-2"
      aria-busy={pending}
    >
      {filters.view !== "all" ? <input type="hidden" name="view" value={filters.view} /> : null}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Search subject, #number, customer or message"
            aria-label="Search tickets"
            className="pl-8"
          />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <NativeSelect
          name="priority"
          defaultValue={filters.priority ?? ""}
          aria-label="Filter by priority"
        >
          <option value="">Any priority</option>
          {TICKET_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="assignee"
          defaultValue={filters.assignee ?? ""}
          aria-label="Filter by assignee"
        >
          <option value="">Anyone</option>
          <option value="none">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          name="category"
          defaultValue={filters.category ?? ""}
          aria-label="Filter by category"
        >
          <option value="">Any category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect name="tag" defaultValue={filters.tag ?? ""} aria-label="Filter by tag">
          <option value="">Any tag</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      {hasActiveFilters(filters) ? (
        <p className="text-sm">
          <Link
            href={inboxHref(base, { view: filters.view, q: "", page: 1 })}
            className="text-primary underline-offset-4 hover:underline"
          >
            Clear search and filters
          </Link>
        </p>
      ) : null}
    </form>
  );
}
