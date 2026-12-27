import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormAlert } from "@/components/shared/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "@/features/auth/components/auth-card";
import { NewPasswordForm } from "@/features/auth/components/new-password-form";
import { getCurrentUser } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Choose a new password" };

/** The reset link (via /auth/confirm) signs the user in, then lands here. */
export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password">
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <ResetPasswordContent />
      </Suspense>
    </AuthCard>
  );
}

async function ResetPasswordContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="grid gap-4">
        <FormAlert>This reset link has expired or was already used.</FormAlert>
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        For <span className="font-medium text-foreground">{user.email}</span>
      </p>
      <NewPasswordForm />
    </div>
  );
}
