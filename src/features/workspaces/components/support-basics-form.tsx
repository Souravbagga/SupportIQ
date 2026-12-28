"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/use-action-form";

import { completeOnboarding } from "../actions";
import type { BusinessHoursForm } from "../business-hours";
import { type SupportBasicsInput, supportBasicsSchema } from "../schemas";
import { BusinessHoursFields } from "./business-hours-fields";

type SupportBasicsFormProps = {
  workspaceId: string;
  timezone: string;
  defaults: { businessHours: BusinessHoursForm; brandColor: string; websiteUrl: string };
};

/** The last onboarding step. Saving it finishes setup and opens the workspace. */
export function SupportBasicsForm({ workspaceId, timezone, defaults }: SupportBasicsFormProps) {
  const form = useForm<SupportBasicsInput, unknown, SupportBasicsInput>({
    resolver: zodResolver(supportBasicsSchema),
    defaultValues: defaults,
  });
  const { onSubmit, pending, formError } = useActionForm(form, (values) =>
    completeOnboarding(workspaceId, values),
  );
  const { errors } = form.formState;

  return (
    <FormProvider {...form}>
      <form method="post" onSubmit={onSubmit} noValidate className="grid gap-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <BusinessHoursFields timezone={timezone} />
        <FormField
          label="Brand colour"
          description="For the chat widget (coming in Phase 2). A hex value like #4f46e5."
          error={errors.brandColor?.message}
        >
          {(control) => (
            <Input
              className="max-w-36 font-mono"
              spellCheck={false}
              {...control}
              {...form.register("brandColor")}
            />
          )}
        </FormField>
        <FormField
          label="Website"
          description="Optional. Where customers find you, starting with https://"
          error={errors.websiteUrl?.message}
        >
          {(control) => (
            <Input
              type="url"
              inputMode="url"
              placeholder="https://"
              {...control}
              {...form.register("websiteUrl")}
            />
          )}
        </FormField>
        <SubmitButton pending={pending} pendingLabel="Finishing…" className="w-full">
          Finish setup
        </SubmitButton>
      </form>
    </FormProvider>
  );
}
