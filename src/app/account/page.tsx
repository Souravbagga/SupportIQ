import { Building2, LayoutDashboard } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { getProfile, requireUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-8 sm:px-6 lg:py-12"
    >
      <PageHeader title="Account" description="Your name, email and password." />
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
  const [profile, params] = await Promise.all([getProfile(user), searchParams]);
  // Same rule as src/app/dev/layout.tsx: development, or CI with ENABLE_DEV_UI=1.
  const showPreviewLink =
    process.env.NODE_ENV !== "production" || process.env.ENABLE_DEV_UI === "1";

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
            <h2>Your workspace</h2>
            <Badge variant="secondary">Coming soon</Badge>
          </CardTitle>
          <CardDescription>
            Creating a workspace and inviting your team comes in the next module.
          </CardDescription>
        </CardHeader>
        {showPreviewLink ? (
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/dev/ui/shell">
                <LayoutDashboard data-icon="inline-start" aria-hidden="true" />
                Open app layout preview
              </Link>
            </Button>
          </CardContent>
        ) : null}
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
