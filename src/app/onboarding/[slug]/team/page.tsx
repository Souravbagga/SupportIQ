import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InviteForm } from "@/features/workspaces/components/invite-form";
import { OnboardingSteps } from "@/features/workspaces/components/onboarding-steps";
import { PendingInvitations } from "@/features/workspaces/components/pending-invitations";
import { onboardingPath } from "@/features/workspaces/onboarding";
import { getPendingInvitations, requireOnboardingWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Invite your team" };

export default function OnboardingTeamPage({ params }: PageProps<"/onboarding/[slug]/team">) {
  return (
    <main id="main-content" className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 lg:py-16">
      <OnboardingSteps current="team" />
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <TeamStep slug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function TeamStep({ slug }: { slug: string }) {
  const { workspace } = await requireOnboardingWorkspace(slug, "team");
  const invitations = await getPendingInvitations(workspace.id);
  const formatDate = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: workspace.timezone,
  }).format;
  const next = onboardingPath(workspace.slug, "basics");

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">Invite your team</h1>
          </CardTitle>
          <CardDescription>
            Create a link for each teammate and send it to them. You can also do this later from
            Team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InviteForm workspaceId={workspace.id} />
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <section className="grid gap-3" aria-labelledby="invites-heading">
          <h2 id="invites-heading" className="text-sm font-semibold text-foreground">
            Invited ({invitations.length})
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

      <div className="flex flex-wrap items-center justify-end gap-2">
        {invitations.length > 0 ? (
          <Button asChild>
            <Link href={next}>
              Continue
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href={next}>
              Skip for now
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
