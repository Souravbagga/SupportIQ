import { z } from "zod";

// The customer list's search lives in the page address (?q=pat&tag=…), like
// the inbox: bookmarkable, and malformed values fall back to the defaults.

export const CUSTOMERS_PAGE_SIZE = 25;

export const customerFiltersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  tag: z.uuid().optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type CustomerFilters = z.infer<typeof customerFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;

export function parseCustomerFilters(params: SearchParams): CustomerFilters {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value || undefined;
  return customerFiltersSchema.parse({
    q: first(params.q) ?? "",
    tag: first(params.tag),
    page: first(params.page),
  });
}

export function hasCustomerFilters(filters: CustomerFilters) {
  return Boolean(filters.q || filters.tag);
}

/** The list's address with some filters changed; changing a filter goes back to page 1. */
export function customersHref(
  base: string,
  filters: CustomerFilters,
  changes: Partial<CustomerFilters> = {},
): string {
  const next: CustomerFilters = { ...filters, ...changes };
  if (!("page" in changes)) next.page = 1;
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.tag) params.set("tag", next.tag);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** How a customer is shown when they may have only a name or only an email. */
export function customerLabel(customer: { name: string | null; email: string | null }) {
  return customer.name ?? customer.email ?? "Unnamed customer";
}
