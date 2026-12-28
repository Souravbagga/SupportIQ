import { Building2, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { getProfile, requireUser } from "@/features/auth/queries";
import { getMyWorkspaces } from "@/features/workspaces/queries";
import { ROLE_LABELS } from "@/features/workspaces/roles";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-8 sm:px-6 lg:py-12"
    >
      <PageHeader title="Account" description="Your name, password and workspaces." />
      {/* Reads the session, so it streams in behind the fallback. */}
      <Suspense fallback={<AccountSkeleton />}>
        <AccountSettings searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AccountSettings({ searchParams }: Pick<PageProps<"/account">, "searchParams">) {
  // The proxy already redirects signed-out visitors; this is the real check.
  const user = await requireUser("/account");
  const [profile, workspaces, params] = await Promise.all([
    getProfile(user),
    getMyWorkspaces(user),
    searchParams,
  ]);

  return (
    <>
      {params.password === "updated" ? (
        <FormAlert variant="success">Your new password is saved.</FormAlert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
          <CardDescription>How your teammates will see you.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm fullName={profile.fullName} email={user.email} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Password</h2>
          </CardTitle>
          <CardDescription>Changing it signs you out on your other devices.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" aria-hidden="true" />
            <h2>Your workspaces</h2>
          </CardTitle>
          <CardDescription>
            {workspaces.length > 0
              ? "Workspaces you belong to."
              : "You're not in a workspace yet. Create one, or ask a teammate for an invite link."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {workspaces.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {workspaces.map((workspace) => (
                <li key={workspace.slug}>
                  <Link
                    href={`/w/${workspace.slug}`}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-muted/60"
                  >
                    <span className="truncate font-medium text-foreground">{workspace.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {ROLE_LABELS[workspace.role]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <Button asChild variant="outline" className="justify-self-start">
            <Link href="/onboarding">
              <Plus data-icon="inline-start" aria-hidden="true" />
              Create workspace
            </Link>
          </Button>
        </CardContent>
      </Card>
    </>
  );
}

function AccountSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Loading account">
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  );
}
