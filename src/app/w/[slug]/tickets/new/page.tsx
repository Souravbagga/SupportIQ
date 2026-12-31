import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { customerLabel } from "@/features/customers/directory";
import { getCustomer } from "@/features/customers/queries";
import { customerIdSchema } from "@/features/customers/schemas";
import { NewTicketForm } from "@/features/tickets/components/new-ticket-form";
import { getCategories } from "@/features/tickets/queries";
import { getMembers, requireWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "New ticket" };

export default function NewTicketPage({
  params,
  searchParams,
}: PageProps<"/w/[slug]/tickets/new">) {
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader
        title="New ticket"
        description="Log a request that came in another way, like a phone call or an email."
      />
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-xl" />}>
        {Promise.all([params, searchParams]).then(([{ slug }, query]) => (
          <NewTicket
            slug={slug}
            customerId={typeof query.customer === "string" ? query.customer : null}
          />
        ))}
      </Suspense>
    </div>
  );
}

async function NewTicket({ slug, customerId }: { slug: string; customerId: string | null }) {
  const { workspace } = await requireWorkspace(slug, `/w/${slug}/tickets/new`);
  const validId = customerId && customerIdSchema.safeParse(customerId).success ? customerId : null;
  const [members, categories, customer] = await Promise.all([
    getMembers(workspace.id),
    getCategories(workspace.id),
    // An unknown or malformed id just shows the normal form.
    validId ? getCustomer(workspace.id, validId) : Promise.resolve(null),
  ]);

  return (
    <Card>
      <CardContent>
        <NewTicketForm
          workspaceId={workspace.id}
          members={members.map((member) => ({ id: member.user_id, name: member.full_name }))}
          categories={categories}
          {...(customer
            ? {
                customer: {
                  id: customer.id,
                  label: customerLabel(customer),
                  email: customer.email,
                },
                changeCustomerHref: `/w/${workspace.slug}/tickets/new`,
              }
            : {})}
        />
      </CardContent>
    </Card>
  );
}
