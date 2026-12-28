"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { signUp } from "../actions";
import { type SignUpInput, signUpSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

type SignUpFormProps = {
  /** Where to land after confirming the email (e.g. an invite link). The server re-checks it. */
  next?: string;
};

export function SignUpForm({ next }: SignUpFormProps = {}) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<SignUpInput, unknown, SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => signUp(values, next),
    (_result, values) => setSentTo(values.email),
  );
  const { errors } = form.formState;

  if (sentTo) {
    return (
      <div className="grid gap-4 text-sm" role="status">
        <MailCheck className="size-8 text-primary" aria-hidden="true" />
        <p className="font-medium text-foreground">Check your email</p>
        <p className="text-muted-foreground">
          We sent a confirmation link to{" "}
          <span className="font-medium text-foreground">{sentTo}</span>. Open it to finish creating
          your account.
        </p>
        <p className="text-muted-foreground">
          No email after a few minutes? Check your spam folder, or{" "}
          <Button variant="link" className="h-auto p-0" onClick={() => setSentTo(null)}>
            try again
          </Button>
          .
        </p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Full name" error={errors.fullName?.message}>
        {(control) => <Input autoComplete="name" {...control} {...form.register("fullName")} />}
      </FormField>
      <FormField label="Work email" error={errors.email?.message}>
        {(control) => (
          <Input type="email" autoComplete="email" {...control} {...form.register("email")} />
        )}
      </FormField>
      <FormField
        label="Password"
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
      <SubmitButton pending={pending} pendingLabel="Creating account…" className="w-full">
        Create account
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
