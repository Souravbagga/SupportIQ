import type { SlugStatus } from "./use-slug-availability";

/** Text under the address field: the full URL and whether it's free. */
export function slugHint(status: SlugStatus, slug: string) {
  const url = `…/w/${slug || "your-team"}`;
  switch (status.state) {
    case "checking":
      return `${url} · Checking…`;
    case "available":
      return `${url} · Available`;
    case "unavailable":
      return `${url} · ${status.message}`;
    default:
      return `${url} · Lowercase letters, numbers and dashes.`;
  }
}
