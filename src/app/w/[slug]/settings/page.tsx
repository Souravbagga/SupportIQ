import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceSettingsForm } from "@/features/workspaces/components/workspace-settings-form";
import { requireWorkspace } from "@/features/workspaces/queries";
import { canManageWorkspace } from "@/features/workspaces/roles";

export const metadata: Metadata = { title: "Workspace settings" };

export default function WorkspaceSettingsPage({ params }: PageProps<"/w/[slug]/settings">) {
  return (
    <div className="grid max-w-2xl gap-6">
      <PageHeader title="Settings" description="The basics of this workspace." />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <GeneralSettings slug={slug} />
        ))}
      </Suspense>
    </div>
  );
}

async function GeneralSettings({ slug }: { slug: string }) {
  const { workspace, role } = await requireWorkspace(slug, `/w/${slug}/settings`);

  return (
    <Card>
      <CardContent>
        <WorkspaceSettingsForm
          // Remount with fresh values after a save changes the address.
          key={workspace.updated_at}
          workspaceId={workspace.id}
          readOnly={!canManageWorkspace(role)}
          defaults={{
            name: workspace.name,
            slug: workspace.slug,
            timezone: workspace.timezone,
            brandColor: workspace.brand_color ?? "",
            websiteUrl: workspace.website_url ?? "",
          }}
        />
      </CardContent>
    </Card>
  );
}
