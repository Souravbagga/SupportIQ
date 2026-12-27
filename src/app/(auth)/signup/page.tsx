import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <AuthCard title="Create your account" description="Set up AI-assisted support for your team.">
      <SignUpForm />
    </AuthCard>
  );
}
