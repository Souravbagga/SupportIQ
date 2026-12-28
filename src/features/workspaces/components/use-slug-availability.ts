"use client";

import { useEffect, useState } from "react";

import { checkSlugAvailable } from "../actions";
import { slugSchema } from "../slug";

export type SlugStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "available" }
  | { state: "unavailable"; message: string };

/**
 * Checks, shortly after typing stops, whether a workspace address is free.
 * Only a hint for the form: creating the workspace checks again.
 *
 * @param current the workspace's own address (when editing), always "available"
 */
export function useSlugAvailability(slug: string, current?: string): SlugStatus {
  const [status, setStatus] = useState<SlugStatus>({ state: "idle" });
  const valid = slugSchema.safeParse(slug).success;
  const skip = !valid || slug === current;

  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setStatus({ state: "checking" });
      checkSlugAvailable(slug)
        .then((result) => {
          if (cancelled) return;
          setStatus(
            result.available
              ? { state: "available" }
              : { state: "unavailable", message: result.message ?? "Not available." },
          );
        })
        .catch(() => {
          if (!cancelled) setStatus({ state: "idle" });
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, skip]);

  return skip ? { state: "idle" } : status;
}
