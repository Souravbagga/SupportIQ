import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LAST_WORKSPACE_COOKIE } from "@/features/auth/paths";
import { requireUser } from "@/features/auth/queries";
import { needsOnboarding, onboardingPath } from "@/features/workspaces/onboarding";
import { getMyWorkspaces } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Opening…" };

/**
 * The signed-in home: opens the last workspace used (if the user is still a
 * member), else their first one, else onboarding to create one. An owner who
 * hasn't finished setting up their workspace goes back to that step.
 *
 * A page, not a Route Handler: after a Server Action (log in) Next navigates
 * inside the app, and only a page's redirect() is followed there.
 */
export default function AppHomePage() {
  return (
    <main id="main-content" className="flex flex-1 items-center justify-center p-8">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Opening your workspace…</p>}>
        <OpenWorkspace />
      </Suspense>
    </main>
  );
}

async function OpenWorkspace(): Promise<never> {
  const user = await requireUser("/app");
  const [workspaces, cookieStore] = await Promise.all([getMyWorkspaces(user), cookies()]);
  const lastUsed = cookieStore.get(LAST_WORKSPACE_COOKIE)?.value;
  const target = workspaces.find((workspace) => workspace.slug === lastUsed) ?? workspaces[0];

  if (!target) redirect("/onboarding");
  if (needsOnboarding(target)) redirect(onboardingPath(target.slug, "team"));
  redirect(`/w/${target.slug}`);
}
