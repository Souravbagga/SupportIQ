"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { useActionForm } from "@/lib/use-action-form";

import { type CustomerInput, type CustomerValues, customerSchema } from "../schemas";

/**
 * Add a customer, or edit one's details and notes. The action gets the
 * fields as typed and validates them itself with the same schema.
 */
export function CustomerForm({
  defaults,
  submitLabel,
  action,
}: {
  defaults: CustomerValues;
  submitLabel: string;
  action: (values: CustomerValues) => Promise<ActionResult>;
}) {
  const form = useForm<CustomerValues, unknown, CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: defaults,
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    () => action(form.getValues()),
    (result) => {
      // What's in the form is now the stored value. The page then reloads the
      // customer and remounts this form, so the confirmation is a toast.
      form.reset(form.getValues());
      if (result.message) toast.success(result.message);
    },
  );
  const { errors, isDirty } = form.formState;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Name" error={errors.name?.message}>
        {(control) => (
          <Input autoComplete="off" maxLength={120} {...control} {...form.register("name")} />
        )}
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input
            type="email"
            autoComplete="off"
            maxLength={254}
            {...control}
            {...form.register("email")}
          />
        )}
      </FormField>
      <FormField label="Phone" error={errors.phone?.message}>
        {(control) => (
          <Input
            type="tel"
            autoComplete="off"
            maxLength={40}
            {...control}
            {...form.register("phone")}
          />
        )}
      </FormField>
      <FormField
        label="Notes"
        error={errors.notes?.message}
        description="Only your team sees these."
      >
        {(control) => (
          <Textarea rows={4} maxLength={5000} {...control} {...form.register("notes")} />
        )}
      </FormField>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending} pendingLabel="Saving…">
          {submitLabel}
        </SubmitButton>
        <span role="status" className="text-xs text-muted-foreground">
          {isDirty && !pending ? "Unsaved changes" : null}
        </span>
      </div>
    </form>
  );
}
