import { SearchX, UserPlus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerList } from "@/features/customers/components/customer-list";
import { CustomersToolbar } from "@/features/customers/components/customers-toolbar";
import {
  CUSTOMERS_PAGE_SIZE,
  type CustomerFilters,
  customerLabel,
  customersHref,
  hasCustomerFilters,
  parseCustomerFilters,
} from "@/features/customers/directory";
import { getCustomers } from "@/features/customers/queries";
import { getTags } from "@/features/tickets/queries";
import { requireWorkspace } from "@/features/workspaces/queries";
import { dateFormatter, timeAgo } from "@/lib/dates";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ params, searchParams }: PageProps<"/w/[slug]/customers">) {
  return (
    <Suspense fallback={<CustomersSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
        <Customers slug={slug} filters={parseCustomerFilters(query)} />
      ))}
    </Suspense>
  );
}

async function Customers({ slug, filters }: { slug: string; filters: CustomerFilters }) {
  const { workspace } = await requireWorkspace(slug, `/w/${slug}/customers`);
  const base = `/w/${workspace.slug}`;
  const list = `${base}/customers`;

  const [{ customers, total }, tags] = await Promise.all([
    getCustomers(workspace.id, filters),
    getTags(workspace.id),
  ]);

  const formatDate = dateFormatter(workspace.timezone);
  const now = new Date();
  const firstShown = (filters.page - 1) * CUSTOMERS_PAGE_SIZE + 1;
  const lastShown = firstShown + customers.length - 1;
  const filtered = hasCustomerFilters(filters);

  return (
    <div className="grid max-w-4xl gap-6">
      <PageHeader
        title="Customers"
        description="Everyone who has contacted your team, and their history."
        actions={
          <Button asChild>
            <Link href={`${list}/new`}>
              <UserPlus data-icon="inline-start" aria-hidden="true" />
              Add customer
            </Link>
          </Button>
        }
      />

      <section className="grid content-start gap-4" aria-labelledby="customers-heading">
        <h2 id="customers-heading" className="sr-only">
          Customer list
        </h2>

        {total === 0 && !filtered ? (
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="Customers are added when your team logs a ticket for them or uses Add customer. Customers from the chat widget are coming soon."
          />
        ) : (
          <>
            <CustomersToolbar
              // A new address resets the form's fields to match it.
              key={customersHref(list, filters)}
              base={list}
              filters={filters}
              tags={tags}
            />
            {customers.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title={filtered ? "No customers match" : "No customers on this page"}
                description={
                  filtered ? "Try another name, email or tag." : "Go back to the first page."
                }
                action={
                  <Button asChild variant="outline">
                    <Link href={list}>{filtered ? "Clear search and filter" : "First page"}</Link>
                  </Button>
                }
              />
            ) : (
              <>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  Showing {firstShown}–{lastShown} of {total}
                </p>
                <CustomerList
                  base={base}
                  customers={customers.map((customer) => ({
                    id: customer.id,
                    label: customerLabel(customer),
                    email: customer.name ? customer.email : null,
                    tickets:
                      customer.ticketCount === 1 ? "1 ticket" : `${customer.ticketCount} tickets`,
                    lastActivity: customer.lastActivityAt
                      ? timeAgo(new Date(customer.lastActivityAt), now, formatDate)
                      : `Added ${formatDate(new Date(customer.createdAt))}`,
                    tags: customer.tags,
                  }))}
                />
                <Pagination
                  previous={
                    filters.page > 1
                      ? customersHref(list, filters, { page: filters.page - 1 })
                      : null
                  }
                  next={
                    lastShown < total
                      ? customersHref(list, filters, { page: filters.page + 1 })
                      : null
                  }
                />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Pagination({ previous, next }: { previous: string | null; next: string | null }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Pages" className="flex justify-between gap-2">
      {previous ? (
        <Button asChild variant="outline" size="sm">
          <Link href={previous}>Previous</Link>
        </Button>
      ) : (
        <span />
      )}
      {next ? (
        <Button asChild variant="outline" size="sm">
          <Link href={next}>Next</Link>
        </Button>
      ) : null}
    </nav>
  );
}

function CustomersSkeleton() {
  return (
    <div className="grid max-w-4xl gap-6" aria-busy="true" aria-label="Loading customers">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
