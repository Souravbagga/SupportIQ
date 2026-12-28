"use client";

import { type ComponentProps, useMemo } from "react";

import { NativeSelect } from "@/components/ui/native-select";
import { useHydrated } from "@/lib/use-hydrated";

import { listTimeZones } from "../timezones";

type TimezoneSelectProps = Omit<ComponentProps<typeof NativeSelect>, "value"> & { value: string };

/**
 * All IANA time zones, e.g. "Europe/London" shown as "Europe / London".
 * Controlled (pass value + onChange). The full list renders after hydration:
 * the server and the browser can know slightly different lists.
 */
export function TimezoneSelect({ value, ...props }: TimezoneSelectProps) {
  const hydrated = useHydrated();
  const zones = useMemo(() => (hydrated ? listTimeZones() : []), [hydrated]);
  const options = zones.includes(value) ? zones : [value, ...zones];

  return (
    <NativeSelect value={value} {...props}>
      {options.map((zone) => (
        <option key={zone} value={zone}>
          {zone.replaceAll("_", " ").replaceAll("/", " / ")}
        </option>
      ))}
    </NativeSelect>
  );
}
