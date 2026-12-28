"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import type { ActionResult } from "@/lib/action-result";

/**
 * Runs a Server Action from a React Hook Form submit and shows its result:
 * field errors next to their inputs, anything else as one form message.
 *
 * The browser has already validated with the same Zod schema; the action
 * validates again because the browser can't be trusted.
 */
export function useActionForm<TValues extends FieldValues, TOutput, TData = undefined>(
  form: UseFormReturn<TValues, unknown, TOutput>,
  action: (values: TOutput) => Promise<ActionResult<TData>>,
  onSuccess?: (result: Extract<ActionResult<TData>, { ok: true }>, values: TOutput) => void,
) {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      let result: ActionResult<TData>;
      try {
        result = await action(values);
      } catch (error) {
        // A redirect from the action is how Next navigates: let it through.
        unstable_rethrow(error);
        // Anything else (connection lost, server error): say so on the form
        // instead of replacing the page with the error screen.
        console.error(error);
        setFormError("Couldn't reach the server. Check your connection and try again.");
        return;
      }
      if (result.ok) {
        onSuccess?.(result, values);
        return;
      }

      const fieldNames = Object.keys(form.getValues());
      let shownOnField = false;
      for (const [name, messages] of Object.entries(result.fieldErrors ?? {})) {
        if (fieldNames.includes(name) && messages[0]) {
          form.setError(name as Path<TValues>, { message: messages[0] });
          shownOnField = true;
        }
      }
      if (!shownOnField) setFormError(result.message);
    });
  });

  return { onSubmit, pending, formError };
}
