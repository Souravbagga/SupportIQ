import { describe, expect, it } from "vitest";

import { dateFormatter, dateTimeFormatter, timeAgo } from "./dates";

describe("dateFormatter", () => {
  const date = new Date("2026-12-28T23:30:00Z");

  it("formats in the given time zone", () => {
    expect(dateFormatter("UTC")(date)).toBe("28 Dec 2026");
    expect(dateFormatter("Asia/Tokyo")(date)).toBe("29 Dec 2026");
  });

  it("falls back to UTC for an unknown zone instead of throwing", () => {
    expect(dateFormatter("XYZ+5")(date)).toBe("28 Dec 2026");
  });
});

describe("dateTimeFormatter", () => {
  it("formats date and 24-hour time in the given zone", () => {
    expect(dateTimeFormatter("UTC")(new Date("2026-12-28T14:05:00Z"))).toBe("28 Dec 2026, 14:05");
    expect(dateTimeFormatter("XYZ+5")(new Date("2026-12-28T14:05:00Z"))).toBe("28 Dec 2026, 14:05");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-28T12:00:00Z");
  const format = dateFormatter("UTC");
  const ago = (seconds: number) => timeAgo(new Date(now.getTime() - seconds * 1000), now, format);

  it("uses short relative times for the last week", () => {
    expect(ago(30)).toBe("just now");
    expect(ago(5 * 60)).toBe("5 min. ago");
    expect(ago(3 * 3600)).toBe("3 hr. ago");
    expect(ago(30 * 3600)).toBe("yesterday");
    expect(ago(4 * 86400)).toBe("4 days ago");
  });

  it("shows the date after a week", () => {
    expect(ago(10 * 86400)).toBe("18 Dec 2026");
  });
});
