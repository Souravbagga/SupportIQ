import { ArrowRight, Settings, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { canManageWorkspace, ROLE_LABELS } from "@/features/workspaces/roles";
import { requireWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default function WorkspaceDashboardPage({ params }: PageProps<"/w/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      {params.then(({ slug }) => (
        <Dashboard slug={slug} />
      ))}
    </Suspense>
  );
}

async function Dashboard({ slug }: { slug: string }) {
  const { workspace, role } = await requireWorkspace(slug, `/w/${slug}`);
  const base = `/w/${workspace.slug}`;
  const manager = canManageWorkspace(role);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={workspace.name}
        description={
          <>
            You&apos;re {role === "admin" || role === "agent" ? "an" : "the"}{" "}
            {ROLE_LABELS[role].toLowerCase()} of this workspace.
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2>Your team</h2>
            </CardTitle>
            <CardDescription>
              {manager
                ? "Invite teammates with a link and choose their role."
                : "See who else works in this workspace."}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button asChild variant="outline">
              <Link href={`${base}/settings/members`}>
                {manager ? "Invite your team" : "View team"}
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2>Workspace settings</h2>
            </CardTitle>
            <CardDescription>Name, address, time zone and brand colour.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button asChild variant="outline">
              <Link href={`${base}/settings`}>
                Open settings
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <h2>Inbox, tickets and AI replies</h2>
            <Badge variant="secondary">Coming soon</Badge>
          </CardTitle>
          <CardDescription>
            Conversations, tickets, the knowledge base and analytics arrive in the next phases. Your
            dashboard will show real numbers from them then.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
