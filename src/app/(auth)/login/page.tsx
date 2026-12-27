import type { Metadata } from "next";

import { AuthComingSoon } from "../_components/auth-coming-soon";

export const metadata: Metadata = { title: "Log in · SupportIQ" };

export default function LoginPage() {
  return <AuthComingSoon title="Log in to SupportIQ" description="Welcome back." />;
}
