"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import { DAY_LABELS, DAYS } from "../business-hours";
import type { BusinessHoursInput } from "../schemas";

/**
 * One row per day: open or closed, and from–to times. Use inside a
 * <FormProvider> whose values include `businessHours`.
 */
export function BusinessHoursFields({ timezone }: { timezone: string }) {
  const form = useFormContext<BusinessHoursInput>();
  const hours = useWatch({ control: form.control, name: "businessHours" });
  const errors = form.formState.errors.businessHours;
  const disabled = form.formState.disabled;

  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium">Business hours</legend>
      <p className="mb-1 text-xs text-muted-foreground">
        When your team answers, in {timezone.replaceAll("_", " ")} time. Outside these hours the AI
        assistant will tell customers when to expect a reply (coming in a later phase).
      </p>
      <ul className="grid gap-1.5">
        {DAYS.map((day) => {
          const open = hours?.[day]?.enabled ?? false;
          const error = errors?.[day]?.close?.message ?? errors?.[day]?.open?.message;
          const errorId = `hours-${day}-error`;
          return (
            <li key={day} className="grid gap-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <label className="flex w-32 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    {...form.register(`businessHours.${day}.enabled`)}
                  />
                  {DAY_LABELS[day]}
                </label>
                {open ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      aria-label={`${DAY_LABELS[day]} opens`}
                      aria-invalid={Boolean(errors?.[day]?.open)}
                      aria-describedby={error ? errorId : undefined}
                      className="w-28"
                      {...form.register(`businessHours.${day}.open`)}
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      type="time"
                      aria-label={`${DAY_LABELS[day]} closes`}
                      aria-invalid={Boolean(errors?.[day]?.close)}
                      aria-describedby={error ? errorId : undefined}
                      className="w-28"
                      {...form.register(`businessHours.${day}.close`)}
                    />
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Closed</span>
                )}
              </div>
              {error ? (
                <p id={errorId} className="text-xs font-medium text-destructive">
                  {error}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
