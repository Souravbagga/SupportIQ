import { CircleX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { LogOutButton } from "@/features/auth/components/log-out-button";
import { getCurrentUser } from "@/features/auth/queries";
import { AcceptInvitationButton } from "@/features/workspaces/components/accept-invitation-button";
import { getInvitation } from "@/features/workspaces/queries";
import { ROLE_LABELS } from "@/features/workspaces/roles";

// The link is a secret: keep it out of search engines.
export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false } };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<LoadingCard />}>
      {params.then(({ token }) => (
        <Invitation token={token} />
      ))}
    </Suspense>
  );
}

const STATUS_MESSAGES: Record<string, string> = {
  accepted: "This invitation was already used. If it was yours, log in to open the workspace.",
  revoked: "This invitation was cancelled. Ask the person who invited you for a new link.",
  expired: "This invitation has expired. Ask the person who invited you for a new link.",
};

async function Invitation({ token }: { token: string }) {
  const [invitation, user] = await Promise.all([getInvitation(token), getCurrentUser()]);
  const path = `/invite/${token}`;

  if (!invitation || invitation.status !== "pending") {
    return (
      <AuthCard title="Invitation not available">
        <div className="grid gap-4 text-sm text-muted-foreground">
          <CircleX className="size-8 text-destructive" aria-hidden="true" />
          <p>
            {invitation
              ? STATUS_MESSAGES[invitation.status]
              : "This invite link isn't valid. Check you copied all of it, or ask for a new one."}
          </p>
          <Button asChild variant="outline">
            <Link href={user ? "/app" : "/login"}>{user ? "Go to my workspaces" : "Log in"}</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  const intro = (
    <>
      {invitation.inviter_name || "A teammate"} invited you to join{" "}
      <span className="font-medium text-foreground">{invitation.workspace_name}</span> as an{" "}
      {ROLE_LABELS[invitation.role].toLowerCase()}.
    </>
  );

  if (!user) {
    const next = encodeURIComponent(path);
    return (
      <AuthCard title={`Join ${invitation.workspace_name}`} description={intro}>
        <div className="grid gap-3 text-sm">
          <p className="text-muted-foreground">
            Log in or create an account with{" "}
            <span className="font-medium text-foreground">{invitation.email}</span> to accept.
          </p>
          <Button asChild>
            <Link href={`/login?next=${next}`}>Log in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/signup?next=${next}`}>Create an account</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    return (
      <AuthCard title="Wrong account" description={intro}>
        <div className="grid gap-3 text-sm text-muted-foreground">
          <p>
            This invitation is for{" "}
            <span className="font-medium text-foreground">{invitation.email}</span>, but you&apos;re
            logged in as <span className="font-medium text-foreground">{user.email}</span>. Log out,
            then open the link again and use that email.
          </p>
          <LogOutButton variant="outline" />
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`Join ${invitation.workspace_name}`} description={intro}>
      <AcceptInvitationButton token={token} workspaceName={invitation.workspace_name} />
    </AuthCard>
  );
}

function LoadingCard() {
  return (
    <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-12">
      <Skeleton className="h-64 w-full max-w-sm rounded-xl" />
    </main>
  );
}
