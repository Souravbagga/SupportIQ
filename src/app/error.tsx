"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/error-state";

/**
 * Shown when a page throws unexpectedly (for example, the database is
 * unreachable). Never shows the raw error to the visitor.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="flex flex-1 items-center justify-center bg-canvas px-4 py-16"
    >
      <ErrorState
        className="w-full max-w-md"
        description="This page couldn't load. Please try again in a moment."
        onRetry={retry}
      />
    </main>
  );
}
