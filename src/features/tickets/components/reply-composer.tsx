"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionForm } from "@/lib/use-action-form";
import { cn } from "@/lib/utils";

import { sendMessage } from "../actions";
import { type MessageValues, messageSchema } from "../schemas";

const MODES = [
  { value: "agent", label: "Reply" },
  { value: "internal_note", label: "Internal note" },
] as const;

/** Write a reply to the customer or a note for the team. */
export function ReplyComposer({ ticketId }: { ticketId: string }) {
  const form = useForm<MessageValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { type: "agent", body: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => sendMessage(ticketId, values),
    (_, values) => form.reset({ type: values.type, body: "" }),
  );
  const type = useWatch({ control: form.control, name: "type" });
  const bodyError = form.formState.errors.body?.message;

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      noValidate
      className={cn(
        "grid gap-3 rounded-xl border p-3",
        type === "internal_note" ? "border-warning/50 bg-warning/10" : "bg-card",
      )}
    >
      <fieldset className="flex gap-1">
        <legend className="sr-only">Message type</legend>
        {MODES.map((mode) => (
          <label
            key={mode.value}
            className={cn(
              "cursor-pointer rounded-md px-2.5 py-1 text-sm text-muted-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              type === mode.value && "bg-muted font-medium text-foreground",
            )}
          >
            <input type="radio" value={mode.value} className="sr-only" {...form.register("type")} />
            {mode.label}
          </label>
        ))}
      </fieldset>

      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <div className="grid gap-1.5">
        <Label htmlFor="reply-body" className="sr-only">
          {type === "agent" ? "Reply to the customer" : "Note for your team"}
        </Label>
        <Textarea
          id="reply-body"
          rows={4}
          maxLength={10000}
          placeholder={
            type === "agent" ? "Write your reply…" : "Write a note only your team can see…"
          }
          aria-invalid={Boolean(bodyError)}
          aria-describedby={bodyError ? "reply-body-error" : "reply-body-hint"}
          className="bg-background"
          {...form.register("body")}
        />
        {bodyError ? (
          <p id="reply-body-error" className="text-sm text-destructive">
            {bodyError}
          </p>
        ) : (
          <p id="reply-body-hint" className="text-xs text-muted-foreground">
            {type === "agent"
              ? "Replies are saved on the ticket. Delivering them to the customer comes with the chat widget (coming soon)."
              : "Customers never see internal notes."}
          </p>
        )}
      </div>

      <div>
        <SubmitButton pending={pending} pendingLabel="Saving…">
          {type === "agent" ? "Save reply" : "Add note"}
        </SubmitButton>
      </div>
    </form>
  );
}
