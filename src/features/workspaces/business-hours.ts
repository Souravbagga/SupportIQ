import { z } from "zod";

/**
 * Business hours: when the team answers. Stored in workspaces.business_hours
 * as only the open days, e.g. { "mon": { "open": "09:00", "close": "17:00" } }.
 * A missing day is closed. Times are in the workspace's time zone.
 */

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];

export const DAY_LABELS: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:00.");

const dayFormSchema = z
  .object({ enabled: z.boolean(), open: time, close: time })
  .refine((day) => !day.enabled || day.open < day.close, {
    message: "Closing time must be after opening time.",
    path: ["close"],
  });

/** What the form edits: every day, with an on/off switch. */
export const businessHoursFormSchema = z.object({
  mon: dayFormSchema,
  tue: dayFormSchema,
  wed: dayFormSchema,
  thu: dayFormSchema,
  fri: dayFormSchema,
  sat: dayFormSchema,
  sun: dayFormSchema,
});
export type BusinessHoursForm = z.infer<typeof businessHoursFormSchema>;

const storedDaySchema = z.object({ open: time, close: time });
export type StoredBusinessHours = Partial<Record<Day, { open: string; close: string }>>;

const WEEKDAY = { enabled: true, open: "09:00", close: "17:00" };
const CLOSED = { enabled: false, open: "09:00", close: "17:00" };

/** Monday to Friday, 9 to 5: a sensible starting point. */
export const DEFAULT_BUSINESS_HOURS: BusinessHoursForm = {
  mon: WEEKDAY,
  tue: WEEKDAY,
  wed: WEEKDAY,
  thu: WEEKDAY,
  fri: WEEKDAY,
  sat: CLOSED,
  sun: CLOSED,
};

export function toStoredBusinessHours(form: BusinessHoursForm): StoredBusinessHours {
  const stored: StoredBusinessHours = {};
  for (const day of DAYS) {
    const { enabled, open, close } = form[day];
    if (enabled) stored[day] = { open, close };
  }
  return stored;
}

/** Reads the stored value; anything unexpected falls back to the defaults. */
export function fromStoredBusinessHours(value: unknown): BusinessHoursForm {
  if (!isSet(value)) return DEFAULT_BUSINESS_HOURS;
  const result = { ...DEFAULT_BUSINESS_HOURS };
  for (const day of DAYS) {
    const parsed = storedDaySchema.safeParse((value as Record<string, unknown>)[day]);
    result[day] = parsed.success ? { enabled: true, ...parsed.data } : { ...CLOSED };
  }
  return result;
}

/** True once business hours have been saved (at least one open day). */
export function isSet(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    DAYS.some((day) => storedDaySchema.safeParse((value as Record<string, unknown>)[day]).success)
  );
}
