"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/use-action-form";

import { updateWorkspace } from "../actions";
import { type UpdateWorkspaceInput, updateWorkspaceSchema } from "../schemas";
import { slugHint } from "./slug-hint";
import { TimezoneSelect } from "./timezone-select";
import { useSlugAvailability } from "./use-slug-availability";

type WorkspaceSettingsFormProps = {
  workspaceId: string;
  defaults: UpdateWorkspaceInput;
  /** Agents see the settings but can't change them (the database refuses anyway). */
  readOnly: boolean;
};

const DEFAULT_BRAND_COLOR = "#4f46e5";

export function WorkspaceSettingsForm({
  workspaceId,
  defaults,
  readOnly,
}: WorkspaceSettingsFormProps) {
  const form = useForm<UpdateWorkspaceInput, unknown, UpdateWorkspaceInput>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: { ...defaults, brandColor: defaults.brandColor || DEFAULT_BRAND_COLOR },
    disabled: readOnly,
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => updateWorkspace(workspaceId, values),
    (result, values) => {
      form.reset(values);
      toast.success(result.message ?? "Saved.");
    },
  );
  const { errors } = form.formState;
  const slug = useWatch({ control: form.control, name: "slug" });
  const brandColor = useWatch({ control: form.control, name: "brandColor" });
  const availability = useSlugAvailability(slug, defaults.slug);

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-4">
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <FormField label="Workspace name" error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register("name")} />}
      </FormField>
      <FormField
        label="Workspace address"
        description={
          <>
            {slugHint(availability, slug)}
            {!readOnly ? " Changing it breaks old links to this workspace." : null}
          </>
        }
        error={
          errors.slug?.message ??
          (availability.state === "unavailable" ? availability.message : undefined)
        }
      >
        {(control) => (
          <Input autoCapitalize="none" spellCheck={false} {...control} {...form.register("slug")} />
        )}
      </FormField>
      <FormField label="Time zone" error={errors.timezone?.message}>
        {(control) => (
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => <TimezoneSelect {...control} {...field} />}
          />
        )}
      </FormField>
      <FormField
        label="Brand colour"
        description="Used by the chat widget later. A hex value like #4f46e5."
        error={errors.brandColor?.message}
      >
        {(control) => (
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-8 shrink-0 rounded-md border"
              style={{
                backgroundColor: /^#[0-9a-f]{6}$/i.test(brandColor) ? brandColor : "transparent",
              }}
            />
            <Input
              className="max-w-36 font-mono"
              spellCheck={false}
              {...control}
              {...form.register("brandColor")}
            />
          </div>
        )}
      </FormField>
      <FormField
        label="Website"
        description="Optional. Your company's site, starting with https://"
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
      {readOnly ? (
        <FormAlert variant="info">Only owners and admins can change these settings.</FormAlert>
      ) : (
        <SubmitButton
          pending={pending}
          pendingLabel="Saving…"
          disabled={!form.formState.isDirty || availability.state === "unavailable"}
          className="justify-self-start"
        >
          Save changes
        </SubmitButton>
      )}
    </form>
  );
}
