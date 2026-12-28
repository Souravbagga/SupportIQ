"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

import { resetPassword } from "../actions";
import { type NewPasswordInput, newPasswordSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

/** Last step of "forgot password". On success the action redirects to the account page. */
export function NewPasswordForm() {
  const form = useForm<NewPasswordInput, unknown, NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(form, resetPassword);
  const { errors } = form.formState;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField
        label="New password"
        description="At least 8 characters."
        error={errors.password?.message}
      >
        {(control) => (
          <Input
            type="password"
            autoComplete="new-password"
            {...control}
            {...form.register("password")}
          />
        )}
      </FormField>
      <FormField label="Repeat new password" error={errors.confirmPassword?.message}>
        {(control) => (
          <Input
            type="password"
            autoComplete="new-password"
            {...control}
            {...form.register("confirmPassword")}
          />
        )}
      </FormField>
      <SubmitButton pending={pending} pendingLabel="Saving…" className="w-full">
        Set new password
      </SubmitButton>
    </form>
  );
}
