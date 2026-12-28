"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

import { updateProfile } from "../actions";
import { type UpdateProfileInput, updateProfileSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

type ProfileFormProps = { fullName: string; email: string };

export function ProfileForm({ fullName, email }: ProfileFormProps) {
  const form = useForm<UpdateProfileInput, unknown, UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { fullName },
  });
  const { onSubmit, pending, formError } = useActionForm(form, updateProfile, (result, values) => {
    form.reset(values);
    toast.success(result.message ?? "Saved.");
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Full name" error={form.formState.errors.fullName?.message}>
        {(control) => <Input autoComplete="name" {...control} {...form.register("fullName")} />}
      </FormField>
      <FormField label="Email" description="Changing your email is coming soon.">
        {(control) => <Input type="email" value={email} readOnly disabled {...control} />}
      </FormField>
      <SubmitButton
        pending={pending}
        pendingLabel="Saving…"
        disabled={!form.formState.isDirty}
        className="justify-self-start"
      >
        Save name
      </SubmitButton>
    </form>
  );
}
