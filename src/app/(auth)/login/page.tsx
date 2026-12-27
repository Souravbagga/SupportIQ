import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { LogInForm } from "@/features/auth/components/log-in-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthCard title="Log in to SupportIQ" description="Welcome back.">
      {/* The form reads ?next= and ?error= from the URL, so it streams in. */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LogInForm />
      </Suspense>
    </AuthCard>
  );
}
