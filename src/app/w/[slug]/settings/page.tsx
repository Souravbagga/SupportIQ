import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CategorySettings } from "@/features/tickets/components/category-settings";
import { getCategories } from "@/features/tickets/queries";
import { fromStoredBusinessHours } from "@/features/workspaces/business-hours";
import { BusinessHoursSettingsForm } from "@/features/workspaces/components/business-hours-form";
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
  const readOnly = !canManageWorkspace(role);
  const categories = await getCategories(workspace.id);

  return (
    <>
      <Card>
        <CardContent>
          <WorkspaceSettingsForm
            // Remount with fresh values after a save changes the address.
            key={workspace.updated_at}
            workspaceId={workspace.id}
            readOnly={readOnly}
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
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Business hours</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BusinessHoursSettingsForm
            key={workspace.updated_at}
            workspaceId={workspace.id}
            timezone={workspace.timezone}
            businessHours={fromStoredBusinessHours(workspace.business_hours)}
            readOnly={readOnly}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Ticket categories</h2>
          </CardTitle>
          <CardDescription>
            Sort tickets by topic. Agents pick one on each ticket; the inbox can filter by it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategorySettings
            workspaceId={workspace.id}
            categories={categories}
            canManage={!readOnly}
          />
        </CardContent>
      </Card>
    </>
  );
}
