import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { NewTicketForm } from "@/features/tickets/components/new-ticket-form";
import { getCategories } from "@/features/tickets/queries";
import { getMembers, requireWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "New ticket" };

export default function NewTicketPage({ params }: PageProps<"/w/[slug]/tickets/new">) {
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader
        title="New ticket"
        description="Log a request that came in another way, like a phone call or an email."
      />
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <NewTicket slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function NewTicket({ slug }: { slug: string }) {
  const { workspace } = await requireWorkspace(slug, `/w/${slug}/tickets/new`);
  const [members, categories] = await Promise.all([
    getMembers(workspace.id),
    getCategories(workspace.id),
  ]);

  return (
    <Card>
      <CardContent>
        <NewTicketForm
          workspaceId={workspace.id}
          members={members.map((member) => ({ id: member.user_id, name: member.full_name }))}
          categories={categories}
        />
      </CardContent>
    </Card>
  );
}
