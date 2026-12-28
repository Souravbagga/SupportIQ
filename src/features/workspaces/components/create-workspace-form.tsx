"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/use-action-form";

import { createWorkspace } from "../actions";
import { type CreateWorkspaceInput, createWorkspaceSchema } from "../schemas";
import { slugify } from "../slug";
import { browserTimeZone } from "../timezones";
import { slugHint } from "./slug-hint";
import { TimezoneSelect } from "./timezone-select";
import { useSlugAvailability } from "./use-slug-availability";

export function CreateWorkspaceForm() {
  const form = useForm<CreateWorkspaceInput, unknown, CreateWorkspaceInput>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "", slug: "", timezone: "UTC" },
  });
  const { onSubmit, pending, formError } = useActionForm(form, createWorkspace);
  const { errors } = form.formState;

  // Default to the visitor's own time zone (only known in the browser).
  useEffect(() => {
    form.setValue("timezone", browserTimeZone());
  }, [form]);

  // The address follows the name until the user edits it themselves.
  const [slugEdited, setSlugEdited] = useState(false);
  const name = useWatch({ control: form.control, name: "name" });
  const slug = useWatch({ control: form.control, name: "slug" });
  useEffect(() => {
    if (!slugEdited) form.setValue("slug", slugify(name));
  }, [name, slugEdited, form]);

  const availability = useSlugAvailability(slug);
  const slugRegister = form.register("slug", { onChange: () => setSlugEdited(true) });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField
        label="Workspace name"
        description="Usually your company or team name."
        error={errors.name?.message}
      >
        {(control) => <Input autoComplete="organization" {...control} {...form.register("name")} />}
      </FormField>
      <FormField
        label="Workspace address"
        description={slugHint(availability, slug)}
        error={
          errors.slug?.message ??
          (availability.state === "unavailable" ? availability.message : undefined)
        }
      >
        {(control) => (
          <Input autoCapitalize="none" spellCheck={false} {...control} {...slugRegister} />
        )}
      </FormField>
      <FormField
        label="Time zone"
        description="Used for business hours and reports. You can change it later."
        error={errors.timezone?.message}
      >
        {(control) => (
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => <TimezoneSelect {...control} {...field} />}
          />
        )}
      </FormField>
      <SubmitButton
        pending={pending}
        pendingLabel="Creating workspace…"
        disabled={availability.state === "unavailable"}
        className="w-full"
      >
        Create workspace
      </SubmitButton>
    </form>
  );
}
