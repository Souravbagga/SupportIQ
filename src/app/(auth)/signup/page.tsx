import type { Metadata } from "next";

import { AuthComingSoon } from "../_components/auth-coming-soon";

export const metadata: Metadata = { title: "Sign up · SupportIQ" };

export default function SignupPage() {
  return (
    <AuthComingSoon
      title="Create your account"
      description="Set up a workspace for your support team."
    />
  );
}
