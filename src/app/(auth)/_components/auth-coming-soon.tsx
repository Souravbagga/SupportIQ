import { ArrowLeft, LayoutDashboard } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthComingSoonProps = {
  title: string;
  description: string;
};

/**
 * Temporary stand-in for the login and sign-up pages until Module 1.3 connects
 * Supabase Auth. It says plainly that accounts aren't live yet (no fake form).
 * In development it links to the app layout preview so the flow can be clicked through.
 */
export function AuthComingSoon({ title, description }: AuthComingSoonProps) {
  // Same rule as src/app/dev/layout.tsx: development, or CI with ENABLE_DEV_UI=1.
  const showPreviewLink =
    process.env.NODE_ENV !== "production" || process.env.ENABLE_DEV_UI === "1";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="rounded-lg border border-info/20 bg-info/5 px-3 py-2 text-xs text-info">
            Accounts aren&apos;t connected yet. This page gets its real form in the next module.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          {showPreviewLink ? (
            <Button asChild className="w-full">
              <Link href="/dev/ui/shell">
                <LayoutDashboard data-icon="inline-start" />
                Open app preview
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost" className="w-full">
            <Link href="/">
              <ArrowLeft data-icon="inline-start" />
              Back to home
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
