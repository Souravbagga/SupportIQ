import { describe, expect, it } from "vitest";

import { dateFormatter } from "./dates";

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
