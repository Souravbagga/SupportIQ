import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InviteForm } from "@/features/workspaces/components/invite-form";
import { MembersList } from "@/features/workspaces/components/members-list";
import { PendingInvitations } from "@/features/workspaces/components/pending-invitations";
import { getMembers, getPendingInvitations, requireWorkspace } from "@/features/workspaces/queries";
import { canManageWorkspace } from "@/features/workspaces/roles";

export const metadata: Metadata = { title: "Team" };

export default function MembersPage({ params }: PageProps<"/w/[slug]/settings/members">) {
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader
        title="Team"
        description="Who can work in this workspace, and what they can do."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <Members slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function Members({ slug }: { slug: string }) {
  const { user, workspace, role } = await requireWorkspace(slug, `/w/${slug}/settings/members`);
  const manager = canManageWorkspace(role);
  const [members, invitations] = await Promise.all([
    getMembers(workspace.id),
    manager ? getPendingInvitations(workspace.id) : Promise.resolve([]),
  ]);

  // Dates are formatted here, on the server, in the workspace's time zone, so
  // the browser shows exactly what was rendered.
  const formatDate = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: workspace.timezone,
  }).format;

  return (
    <>
      {manager ? (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Invite a teammate</h2>
            </CardTitle>
            <CardDescription>
              Create a link for their email address. They log in or sign up with that email to join.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InviteForm workspaceId={workspace.id} />
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-3" aria-labelledby="members-heading">
        <h2 id="members-heading" className="text-sm font-semibold text-foreground">
          Members ({members.length})
        </h2>
        <MembersList
          workspaceId={workspace.id}
          workspaceName={workspace.name}
          currentUserId={user.id}
          myRole={role}
          members={members.map((member) => ({
            userId: member.user_id,
            name: member.full_name,
            email: member.email,
            role: member.role,
            joined: formatDate(new Date(member.joined_at)),
          }))}
        />
      </section>

      {manager && invitations.length > 0 ? (
        <section className="grid gap-3" aria-labelledby="invites-heading">
          <h2 id="invites-heading" className="text-sm font-semibold text-foreground">
            Pending invites ({invitations.length})
          </h2>
          <PendingInvitations
            workspaceId={workspace.id}
            invitations={invitations.map((invitation) => ({
              id: invitation.id,
              email: invitation.email,
              role: invitation.role,
              expires: formatDate(new Date(invitation.expiresAt)),
            }))}
          />
        </section>
      ) : null}
    </>
  );
}
