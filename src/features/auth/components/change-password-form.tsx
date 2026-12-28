"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

import { changePassword } from "../actions";
import { type ChangePasswordInput, changePasswordSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

/** Password change in account settings. Needs the current password. */
export function ChangePasswordForm() {
  const form = useForm<ChangePasswordInput, unknown, ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(form, changePassword, (result) => {
    form.reset();
    toast.success(result.message ?? "Password updated.");
  });
  const { errors } = form.formState;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Current password" error={errors.currentPassword?.message}>
        {(control) => (
          <Input
            type="password"
            autoComplete="current-password"
            {...control}
            {...form.register("currentPassword")}
          />
        )}
      </FormField>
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
      <SubmitButton pending={pending} pendingLabel="Saving…" className="justify-self-start">
        Change password
      </SubmitButton>
    </form>
  );
}
