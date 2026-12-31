"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useActionForm } from "@/lib/use-action-form";

import { createTicket } from "../actions";
import { PRIORITY_LABELS, TICKET_PRIORITIES } from "../constants";
import { type CreateTicketInput, type CreateTicketValues, createTicketSchema } from "../schemas";

type Option = { id: string; name: string };

export function NewTicketForm({
  workspaceId,
  members,
  categories,
  customer,
  changeCustomerHref,
}: {
  workspaceId: string;
  members: Option[];
  categories: Option[];
  /** When opened from a customer's profile: the ticket is theirs. */
  customer?: { id: string; label: string; email: string | null };
  /** Where "Change" goes: the same form without the customer. */
  changeCustomerHref?: string;
}) {
  const form = useForm<CreateTicketValues, unknown, CreateTicketInput>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      subject: "",
      message: "",
      priority: "normal",
      categoryId: "",
      assigneeId: "",
      customerId: customer?.id ?? "",
    },
  });
  // The action gets the fields as typed (not the parsed result): it validates
  // them with the same schema, exactly as it would any other request.
  const { onSubmit, pending, formError } = useActionForm(form, () =>
    createTicket(workspaceId, form.getValues()),
  );
  const { errors } = form.formState;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-5">
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      {customer ? (
        <div className="grid gap-1">
          <h2 className="text-sm font-semibold text-foreground">Customer</h2>
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-medium text-foreground">{customer.label}</span>
            {customer.email && customer.email !== customer.label ? (
              <span className="text-muted-foreground">{customer.email}</span>
            ) : null}
            {changeCustomerHref ? (
              <Link
                href={changeCustomerHref}
                className="text-primary underline-offset-4 hover:underline"
              >
                Change customer
              </Link>
            ) : null}
          </p>
        </div>
      ) : (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-foreground">Customer</legend>
          <FormField
            label="Email"
            error={errors.customerEmail?.message}
            description="If they've written before, the ticket joins their history."
          >
            {(control) => (
              <Input
                type="email"
                autoComplete="off"
                placeholder="customer@example.com"
                {...control}
                {...form.register("customerEmail")}
              />
            )}
          </FormField>
          <FormField label="Name" error={errors.customerName?.message}>
            {(control) => (
              <Input autoComplete="off" {...control} {...form.register("customerName")} />
            )}
          </FormField>
        </fieldset>
      )}

      <FormField label="Subject" required error={errors.subject?.message}>
        {(control) => (
          <Input
            maxLength={200}
            placeholder="Order #1042 arrived damaged"
            {...control}
            {...form.register("subject")}
          />
        )}
      </FormField>

      <FormField
        label="What the customer needs"
        required
        error={errors.message?.message}
        description="Saved as the customer's first message."
      >
        {(control) => (
          <Textarea rows={6} maxLength={10000} {...control} {...form.register("message")} />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Priority" error={errors.priority?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("priority")}>
              {TICKET_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField label="Category" error={errors.categoryId?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("categoryId")}>
              <option value="">None</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField label="Assign to" error={errors.assigneeId?.message}>
          {(control) => (
            <NativeSelect {...control} {...form.register("assigneeId")}>
              <option value="">Nobody yet</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
      </div>

      <div>
        <SubmitButton pending={pending} pendingLabel="Creating…">
          Create ticket
        </SubmitButton>
      </div>
    </form>
  );
}
