"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

import {
  type CustomerFilters,
  customerFiltersSchema,
  customersHref,
  hasCustomerFilters,
} from "../directory";

/**
 * Search and tag filter. A plain GET form, so it works before JavaScript
 * loads; once it has, changes go through the router with a tidy address.
 */
export function CustomersToolbar({
  base,
  filters,
  tags,
}: {
  base: string;
  filters: CustomerFilters;
  tags: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form));
    const next = customerFiltersSchema.parse({ ...data, page: 1 });
    startTransition(() => router.push(customersHref(base, next)));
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
      aria-label="Search customers"
      onSubmit={onSubmit}
      onChange={(event) => {
        // The tag filter applies as soon as it's picked; the search box waits for Enter.
        if (event.target instanceof HTMLSelectElement) go(event.currentTarget);
      }}
      className="grid gap-2"
      aria-busy={pending}
    >
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Search name or email"
            aria-label="Search by name or email"
            className="pl-8"
          />
        </div>
        <NativeSelect
          name="tag"
          defaultValue={filters.tag ?? ""}
          aria-label="Filter by tag"
          className="w-40"
        >
          <option value="">Any tag</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </div>
      {hasCustomerFilters(filters) ? (
        <p className="text-sm">
          <Link href={base} className="text-primary underline-offset-4 hover:underline">
            Clear search and filter
          </Link>
        </p>
      ) : null}
    </form>
  );
}
