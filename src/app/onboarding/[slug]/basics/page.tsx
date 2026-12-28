import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fromStoredBusinessHours } from "@/features/workspaces/business-hours";
import { OnboardingSteps } from "@/features/workspaces/components/onboarding-steps";
import { SupportBasicsForm } from "@/features/workspaces/components/support-basics-form";
import { onboardingPath } from "@/features/workspaces/onboarding";
import { requireOnboardingWorkspace } from "@/features/workspaces/queries";

export const metadata: Metadata = { title: "Support basics" };

export default function OnboardingBasicsPage({ params }: PageProps<"/onboarding/[slug]/basics">) {
  return (
    <main id="main-content" className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6 lg:py-16">
      <OnboardingSteps current="basics" />
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-xl" />}>
        {params.then(({ slug }) => (
          <BasicsStep slug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function BasicsStep({ slug }: { slug: string }) {
  const { workspace } = await requireOnboardingWorkspace(slug, "basics");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-lg">Support basics</h1>
        </CardTitle>
        <CardDescription>
          When your team is available and how your brand looks. You can change all of this later in
          Settings.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <SupportBasicsForm
          workspaceId={workspace.id}
          timezone={workspace.timezone}
          defaults={{
            businessHours: fromStoredBusinessHours(workspace.business_hours),
            brandColor: workspace.brand_color ?? "#4f46e5",
            websiteUrl: workspace.website_url ?? "",
          }}
        />
        <Link
          href={onboardingPath(workspace.slug, "team")}
          className="justify-self-center text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to inviting your team
        </Link>
      </CardContent>
    </Card>
  );
}
