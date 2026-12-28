/**
 * Formats dates like "28 Dec 2026" in a workspace's time zone. Falls back to
 * UTC if the zone is unknown to this runtime, so one bad value can't break a page.
 */
export function dateFormatter(timeZone: string): (date: Date) => string {
  try {
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone }).format;
  } catch {
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format;
  }
}
