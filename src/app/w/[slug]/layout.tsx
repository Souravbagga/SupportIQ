import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import type { NavSection } from "@/components/layout/nav-types";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile } from "@/features/auth/queries";
import { WorkspaceSwitcher } from "@/features/workspaces/components/workspace-switcher";
import { WorkspaceUserMenu } from "@/features/workspaces/components/workspace-user-menu";
import { getMyWorkspaces, requireWorkspace } from "@/features/workspaces/queries";

/**
 * Every page inside a workspace. Checks the user is a member (404 otherwise)
 * and draws the sidebar. Pages check membership again for their own data:
 * layouts don't re-run on every navigation, and RLS is the real guard.
 */
export default function WorkspaceLayout({ children, params }: LayoutProps<"/w/[slug]">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      {params.then(({ slug }) => (
        <WorkspaceShell slug={slug}>{children}</WorkspaceShell>
      ))}
    </Suspense>
  );
}

async function WorkspaceShell({ slug, children }: { slug: string; children: React.ReactNode }) {
  const { user, workspace } = await requireWorkspace(slug, `/w/${slug}`);
  const [profile, workspaces] = await Promise.all([getProfile(user), getMyWorkspaces(user)]);
  const base = `/w/${workspace.slug}`;

  const sections: NavSection[] = [
    {
      items: [
        { label: "Dashboard", href: base, icon: "dashboard", exact: true },
        { label: "Inbox", href: `${base}/inbox`, icon: "inbox", comingSoon: true },
        { label: "Tickets", href: `${base}/tickets`, icon: "tickets", comingSoon: true },
        { label: "Customers", href: `${base}/customers`, icon: "customers", comingSoon: true },
      ],
    },
    {
      label: "Workspace",
      items: [
        { label: "Knowledge base", href: `${base}/knowledge`, icon: "knowledge", comingSoon: true },
        { label: "Team", href: `${base}/settings/members`, icon: "team" },
        { label: "Analytics", href: `${base}/analytics`, icon: "analytics", comingSoon: true },
        { label: "Settings", href: `${base}/settings`, icon: "settings", exact: true },
      ],
    },
  ];

  return (
    <AppShell
      header={
        <WorkspaceSwitcher
          current={{ name: workspace.name, slug: workspace.slug }}
          workspaces={workspaces}
        />
      }
      sections={sections}
      footer={<WorkspaceUserMenu name={profile.fullName} email={user.email} />}
    >
      {children}
    </AppShell>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-canvas" aria-busy="true" aria-label="Loading workspace">
      <div className="hidden w-60 shrink-0 border-r bg-sidebar p-3 md:block">
        <Skeleton className="h-8 w-full" />
        <div className="mt-6 grid gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-8">
        <Skeleton className="h-8 w-64" />
      </div>
    </div>
  );
}
