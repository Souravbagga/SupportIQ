"use client";

import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type"> & {
  pending: boolean;
  /** Shown while pending, e.g. "Logging in…". */
  pendingLabel?: string;
};

/**
 * A form's submit button: disabled until the page's JavaScript is ready, then
 * shows a spinner and blocks double submits while the form is sending.
 */
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  disabled,
  ...props
}: SubmitButtonProps) {
  const hydrated = useHydrated();
  return (
    <Button type="submit" disabled={!hydrated || pending || disabled} {...props}>
      {pending ? (
        <LoaderCircle className="animate-spin" data-icon="inline-start" aria-hidden="true" />
      ) : null}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
