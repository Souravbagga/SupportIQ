"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import { runAction } from "@/lib/run-action";
import { useActionForm } from "@/lib/use-action-form";

import { createCategory, deleteCategory, renameCategory } from "../actions";
import type { CategorySummary } from "../queries";
import { type CategoryFormValues, categoryFormSchema } from "../schemas";

/**
 * The workspace's ticket categories. Owners and admins add, rename and
 * remove them; agents see the list. The database enforces who may change it.
 */
export function CategorySettings({
  workspaceId,
  categories,
  canManage,
}: {
  workspaceId: string;
  categories: CategorySummary[];
  canManage: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="grid gap-4">
      {categories.length > 0 ? (
        <ul className="grid divide-y rounded-lg border" aria-label="Categories">
          {categories.map((category) => (
            <li key={category.id} className="flex min-h-11 items-center gap-2 px-3 py-1.5">
              {editingId === category.id ? (
                <CategoryNameForm
                  key={category.id}
                  label={`New name for ${category.name}`}
                  submitLabel="Save"
                  defaultName={category.name}
                  action={(values) => renameCategory(category.id, values)}
                  onDone={() => setEditingId(null)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate text-sm">{category.name}</span>
                  {canManage ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(category.id)}
                        aria-label={`Rename ${category.name}`}
                      >
                        <Pencil data-icon="inline-start" aria-hidden="true" />
                        Rename
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            aria-label={`Remove ${category.name}`}
                          >
                            <Trash2 data-icon="inline-start" aria-hidden="true" />
                            Remove
                          </Button>
                        }
                        title={`Remove the category "${category.name}"?`}
                        description="Tickets in this category stay, without a category. You can add it again later, but tickets won't go back into it."
                        confirmLabel="Remove"
                        destructive
                        onConfirm={async () => {
                          await runAction(() => deleteCategory(category.id));
                        }}
                      />
                    </>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No categories yet.{" "}
          {canManage
            ? "Add some to sort tickets, like Billing or Shipping."
            : "Owners and admins can add them."}
        </p>
      )}

      {canManage ? (
        <CategoryNameForm
          label="New category"
          submitLabel="Add category"
          defaultName=""
          action={(values) => createCategory(workspaceId, values)}
        />
      ) : categories.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Only owners and admins can change categories.
        </p>
      ) : null}
    </div>
  );
}

function CategoryNameForm({
  label,
  submitLabel,
  defaultName,
  action,
  onDone,
  onCancel,
}: {
  label: string;
  submitLabel: string;
  defaultName: string;
  action: (values: CategoryFormValues) => Promise<ActionResult>;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const inputId = useId();
  const errorId = useId();
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: defaultName },
  });
  const { onSubmit, pending, formError } = useActionForm(form, action, () => {
    form.reset({ name: "" });
    onDone?.();
  });
  const nameError = form.formState.errors.name?.message;
  const problem = nameError ?? formError;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid flex-1 gap-1.5">
      <label htmlFor={inputId} className={onCancel ? "sr-only" : "text-sm font-medium"}>
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={inputId}
          maxLength={50}
          autoComplete="off"
          autoFocus={Boolean(onCancel)}
          placeholder={onCancel ? undefined : "e.g. Billing"}
          aria-invalid={Boolean(problem)}
          aria-describedby={problem ? errorId : undefined}
          className="min-w-0 flex-1 basis-40"
          {...form.register("name")}
        />
        <SubmitButton pending={pending} pendingLabel="Saving…">
          {submitLabel}
        </SubmitButton>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
      </div>
      {problem ? (
        nameError ? (
          <p id={errorId} className="text-sm text-destructive">
            {nameError}
          </p>
        ) : (
          <FormAlert>
            <span id={errorId}>{formError}</span>
          </FormAlert>
        )
      ) : null}
    </form>
  );
}
