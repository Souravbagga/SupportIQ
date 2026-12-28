import { LayoutDashboard, UserRound } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { LogOutButton } from "@/features/auth/components/log-out-button";
import { getCurrentUser } from "@/features/auth/queries";

import { SignedOutLinks } from "./signed-out-links";

/** Reads the session, so it must render inside <Suspense>. */
export async function HeaderActions() {
  const user = await getCurrentUser();
  if (!user) return <SignedOutLinks />;

  return (
    <>
      <Button asChild variant="ghost">
        {/* /app is a redirect, not a page: nothing to prefetch. */}
        <Link href="/app" prefetch={false}>
          <LayoutDashboard data-icon="inline-start" aria-hidden="true" />
          Open app
        </Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href="/account">
          <UserRound data-icon="inline-start" aria-hidden="true" />
          Account
        </Link>
      </Button>
      <LogOutButton variant="outline" />
    </>
  );
}
