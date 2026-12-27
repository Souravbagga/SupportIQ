import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { HeaderActions } from "./header-actions";

/** Top bar for public and account pages. Shows Log in / Sign up, or Account / Log out. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
          >
            S
          </span>
          <span className="text-sm font-semibold tracking-tight">SupportIQ</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          {/* The session is read per request; the page around it stays static.
              A neutral placeholder avoids flashing "Log in" to signed-in users. */}
          <Suspense fallback={<Skeleton className="h-9 w-40" aria-hidden="true" />}>
            <HeaderActions />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
