import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/features/auth/queries";
import { CreateWorkspaceForm } from "@/features/workspaces/components/create-workspace-form";
import { OnboardingSteps } from "@/features/workspaces/components/onboarding-steps";

export const metadata: Metadata = { title: "Create a workspace" };

export default function OnboardingPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6 lg:py-16">
      <OnboardingSteps current="workspace" />
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">Create a workspace</h1>
          </CardTitle>
          <CardDescription>
            A workspace holds your team, conversations and knowledge base. You can invite teammates
            next.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Checks the session, so it streams in. */}
          <Suspense fallback={<Skeleton className="h-72 w-full" />}>
            <SignedInForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

async function SignedInForm() {
  await requireUser("/onboarding");
  return <CreateWorkspaceForm />;
}
