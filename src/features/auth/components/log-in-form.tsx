"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";

import { logIn } from "../actions";
import { type LogInInput, logInSchema } from "../schemas";
import { useActionForm } from "@/lib/use-action-form";

const LINK_ERRORS: Record<string, string> = {
  link_invalid: "That link is invalid or has expired. Log in, or request a new link.",
};

/** Reads `?next=` and `?error=` from the URL, so render it inside <Suspense>. */
export function LogInForm() {
  const searchParams = useSearchParams();
  // The server re-checks `next` (safeNextPath); this is just passed along.
  const next = searchParams.get("next") ?? undefined;
  const linkError = LINK_ERRORS[searchParams.get("error") ?? ""];

  const form = useForm<LogInInput, unknown, LogInInput>({
    resolver: zodResolver(logInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(form, (values) => logIn(values, next));
  const { errors } = form.formState;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? (
        <FormAlert>{formError}</FormAlert>
      ) : linkError ? (
        <FormAlert>{linkError}</FormAlert>
      ) : null}
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input type="email" autoComplete="email" {...control} {...form.register("email")} />
        )}
      </FormField>
      <div className="grid gap-1.5">
        <FormField label="Password" error={errors.password?.message}>
          {(control) => (
            <Input
              type="password"
              autoComplete="current-password"
              {...control}
              {...form.register("password")}
            />
          )}
        </FormField>
        <Link
          href="/forgot-password"
          className="justify-self-end text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      <SubmitButton pending={pending} pendingLabel="Logging in…" className="w-full">
        Log in
      </SubmitButton>
      <p className="text-center text-xs text-muted-foreground">
        New to SupportIQ?{" "}
        <Link
          href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
