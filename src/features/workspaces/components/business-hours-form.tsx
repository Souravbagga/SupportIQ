"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { useActionForm } from "@/lib/use-action-form";

import { saveBusinessHours } from "../actions";
import type { BusinessHoursForm } from "../business-hours";
import { type BusinessHoursInput, businessHoursSchema } from "../schemas";
import { BusinessHoursFields } from "./business-hours-fields";

type BusinessHoursFormProps = {
  workspaceId: string;
  timezone: string;
  businessHours: BusinessHoursForm;
  readOnly: boolean;
};

/** Business hours in Settings. */
export function BusinessHoursSettingsForm({
  workspaceId,
  timezone,
  businessHours,
  readOnly,
}: BusinessHoursFormProps) {
  const form = useForm<BusinessHoursInput, unknown, BusinessHoursInput>({
    resolver: zodResolver(businessHoursSchema),
    defaultValues: { businessHours },
    disabled: readOnly,
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => saveBusinessHours(workspaceId, values),
    (result, values) => {
      form.reset(values);
      toast.success(result.message ?? "Saved.");
    },
  );

  return (
    <FormProvider {...form}>
      <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <BusinessHoursFields timezone={timezone} />
        {readOnly ? null : (
          <SubmitButton
            pending={pending}
            pendingLabel="Saving…"
            disabled={!form.formState.isDirty}
            className="justify-self-start"
          >
            Save business hours
          </SubmitButton>
        )}
      </form>
    </FormProvider>
  );
}
