import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthCard title="Create your account" description="Set up AI-assisted support for your team.">
      {/* Reads ?next= (e.g. from an invite link), so it streams in. */}
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        {searchParams.then(({ next }) => (
          <SignUpForm next={typeof next === "string" ? next : undefined} />
        ))}
      </Suspense>
    </AuthCard>
  );
}
