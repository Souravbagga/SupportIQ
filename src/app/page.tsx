import Link from "next/link";

import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Customer support that answers itself, and hands off when it can&apos;t.
        </h1>
        <p className="max-w-xl text-balance text-muted-foreground">
          SupportIQ gives your business an AI assistant trained on your own help content, a shared
          inbox for your team, and the reports to see how it&apos;s going.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button asChild size="lg">
            <Link href="/signup">Get started</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">Log in</Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          In development: accounts work today; the support tools are coming soon.
        </p>
      </main>
    </div>
  );
}
