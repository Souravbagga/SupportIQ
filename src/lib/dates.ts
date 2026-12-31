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

/** Like dateFormatter, with the time: "28 Dec 2026, 14:05". */
export function dateTimeFormatter(timeZone: string): (date: Date) => string {
  const options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
    hourCycle: "h23",
  };
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format;
  } catch {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format;
  }
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });

/** "just now", "5 min. ago", "3 hr. ago", "yesterday", "4 days ago"; after a week, the date. */
export function timeAgo(date: Date, now: Date, formatDate: (date: Date) => string): string {
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return relative.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return relative.format(-days, "day");
  return formatDate(date);
}
