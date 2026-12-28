"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

import { requestPasswordReset } from "../actions";
import { type ForgotPasswordInput, forgotPasswordSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput, unknown, ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    requestPasswordReset,
    (_result, values) => setSentTo(values.email),
  );

  if (sentTo) {
    // Same message whether or not the account exists, so this page can't be
    // used to find out who has an account.
    return (
      <FormAlert variant="success">
        If an account exists for <span className="font-medium">{sentTo}</span>, we&apos;ve sent a
        link to reset the password. It expires in one hour.
      </FormAlert>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Email" error={form.formState.errors.email?.message}>
        {(control) => (
          <Input type="email" autoComplete="email" {...control} {...form.register("email")} />
        )}
      </FormField>
      <SubmitButton pending={pending} pendingLabel="Sending…" className="w-full">
        Send reset link
      </SubmitButton>
    </form>
  );
}
