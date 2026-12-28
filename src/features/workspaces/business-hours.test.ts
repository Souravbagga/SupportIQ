import { describe, expect, it } from "vitest";

import {
  DEFAULT_BUSINESS_HOURS,
  businessHoursFormSchema,
  fromStoredBusinessHours,
  isSet,
  toStoredBusinessHours,
} from "./business-hours";

describe("business hours", () => {
  it("stores only the open days", () => {
    expect(toStoredBusinessHours(DEFAULT_BUSINESS_HOURS)).toEqual({
      mon: { open: "09:00", close: "17:00" },
      tue: { open: "09:00", close: "17:00" },
      wed: { open: "09:00", close: "17:00" },
      thu: { open: "09:00", close: "17:00" },
      fri: { open: "09:00", close: "17:00" },
    });
  });

  it("reads back what it stored", () => {
    const form = {
      ...DEFAULT_BUSINESS_HOURS,
      sat: { enabled: true, open: "10:00", close: "14:00" },
    };
    expect(fromStoredBusinessHours(toStoredBusinessHours(form))).toEqual(form);
  });

  it("falls back to the defaults when nothing is set", () => {
    expect(fromStoredBusinessHours({})).toEqual(DEFAULT_BUSINESS_HOURS);
    expect(fromStoredBusinessHours(null)).toEqual(DEFAULT_BUSINESS_HOURS);
    expect(fromStoredBusinessHours({ mon: "garbage" })).toEqual(DEFAULT_BUSINESS_HOURS);
  });

  it("knows whether hours were saved", () => {
    expect(isSet({})).toBe(false);
    expect(isSet([])).toBe(false);
    expect(isSet({ mon: { open: "09:00", close: "17:00" } })).toBe(true);
  });

  it("rejects closing before opening, only on open days", () => {
    const bad = {
      ...DEFAULT_BUSINESS_HOURS,
      mon: { enabled: true, open: "17:00", close: "09:00" },
    };
    const result = businessHoursFormSchema.safeParse(bad);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["mon", "close"]);

    const closed = { ...bad, mon: { ...bad.mon, enabled: false } };
    expect(businessHoursFormSchema.safeParse(closed).success).toBe(true);
  });

  it.each(["9:00", "24:00", "12:60", "noon"])("rejects the time %j", (time) => {
    const bad = { ...DEFAULT_BUSINESS_HOURS, mon: { enabled: true, open: time, close: "23:00" } };
    expect(businessHoursFormSchema.safeParse(bad).success).toBe(false);
  });
});
