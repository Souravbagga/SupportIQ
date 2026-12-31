import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createCustomer } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/components/customer-form";
import { requireWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Add customer" };

export default function NewCustomerPage({ params }: PageProps<"/w/[slug]/customers/new">) {
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader
        title="Add customer"
        description="Add someone before they write in, like a new account you look after."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <NewCustomer slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function NewCustomer({ slug }: { slug: string }) {
  const { workspace } = await requireWorkspace(slug, `/w/${slug}/customers/new`);
  return (
    <Card>
      <CardContent>
        <CustomerForm
          defaults={{ name: "", email: "", phone: "", notes: "" }}
          submitLabel="Add customer"
          action={createCustomer.bind(null, workspace.id)}
        />
      </CardContent>
    </Card>
  );
}
