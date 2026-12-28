"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useActionForm } from "@/lib/use-action-form";

import { inviteMember } from "../actions";
import { ASSIGNABLE_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "../roles";
import { type InviteInput, inviteSchema } from "../schemas";
import { InviteLink } from "./invite-link";

export function InviteForm({ workspaceId }: { workspaceId: string }) {
  const [invite, setInvite] = useState<{ email: string; url: string } | null>(null);
  const form = useForm<InviteInput, unknown, InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "agent" },
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => {
      setInvite(null);
      return inviteMember(workspaceId, values);
    },
    (result) => {
      setInvite({ email: result.data.email, url: result.data.inviteUrl });
      form.reset({ email: "", role: form.getValues("role") });
    },
  );
  const { errors } = form.formState;

  return (
    <div className="grid gap-4">
      <form
        method="post"
        onSubmit={onSubmit}
        noValidate
        className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-start"
      >
        {formError ? <FormAlert className="sm:col-span-3">{formError}</FormAlert> : null}
        <FormField label="Email" error={errors.email?.message}>
          {(control) => (
            <Input
              type="email"
              autoComplete="off"
              placeholder="teammate@company.com"
              {...control}
              {...form.register("email")}
            />
          )}
        </FormField>
        <FormField label="Role" error={errors.role?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("role")}>
              {ASSIGNABLE_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <SubmitButton pending={pending} pendingLabel="Creating…" className="sm:mt-[1.375rem]">
          Create invite link
        </SubmitButton>
        <p className="text-xs text-muted-foreground sm:col-span-3">
          {ASSIGNABLE_ROLES.map(
            (role) => `${ROLE_LABELS[role]}: ${ROLE_DESCRIPTIONS[role].toLowerCase()}`,
          ).join(" ")}{" "}
          Sending invites by email is coming soon; for now, share the link yourself.
        </p>
      </form>
      {invite ? <InviteLink email={invite.email} url={invite.url} /> : null}
    </div>
  );
}
