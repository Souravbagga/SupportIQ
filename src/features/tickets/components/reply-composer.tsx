"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Paperclip, X } from "lucide-react";
import { type ChangeEvent, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/shared/form-alert";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionForm } from "@/lib/use-action-form";
import { cn } from "@/lib/utils";

import { sendMessage } from "../actions";
import {
  ACCEPT_ATTRIBUTE,
  ALLOWED_FILES_HINT,
  fileProblem,
  formatFileSize,
  MAX_ATTACHMENTS,
} from "../attachments";
import { type MessageValues, messageSchema } from "../schemas";
import { finishAttachments, type PendingAttachments } from "../upload-attachments";

const MODES = [
  { value: "agent", label: "Reply" },
  { value: "internal_note", label: "Internal note" },
] as const;

/** Write a reply to the customer or a note for the team, with optional files. */
export function ReplyComposer({ ticketId }: { ticketId: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  // Files of an already saved message that didn't all make it, and why.
  const [leftover, setLeftover] = useState<PendingAttachments | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();

  const form = useForm<MessageValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: { type: "agent", body: "" },
  });
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (values) => sendMessage(ticketId, values),
    (result, values) => {
      form.reset({ type: values.type, body: "" });
      const chosen = files;
      setFiles([]);
      setFileError(null);
      // The message is saved: now its files go up, into its own folder.
      if (chosen.length > 0) upload({ ...result.data, toUpload: chosen, toRecord: [] });
    },
  );
  const type = useWatch({ control: form.control, name: "type" });
  const bodyError = form.formState.errors.body?.message;
  const busy = pending || uploading;

  function upload(work: PendingAttachments) {
    setUploadError(null);
    startUpload(async () => {
      const { left, error } = await finishAttachments(work);
      setLeftover(left);
      setUploadError(error);
    });
  }

  function onPickFiles(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    // Clear the picker so the same file can be picked again after removing it.
    event.target.value = "";
    const problems = picked.map(fileProblem).filter((problem) => problem !== null);
    const next = [...files, ...picked.filter((file) => fileProblem(file) === null)];
    if (next.length > MAX_ATTACHMENTS) {
      problems.push(`Attach at most ${MAX_ATTACHMENTS} files to one message.`);
    }
    setFiles(next.slice(0, MAX_ATTACHMENTS));
    setFileError(problems.length > 0 ? problems.join(" ") : null);
  }

  const pickerDisabled = busy || files.length >= MAX_ATTACHMENTS;

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      noValidate
      aria-busy={busy}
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

      {uploadError ? (
        <FormAlert>
          <span className="grid gap-2">
            <span>{uploadError}</span>
            <span className="flex flex-wrap gap-2">
              {leftover ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => upload(leftover)}
                >
                  Try again
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setLeftover(null);
                  setUploadError(null);
                }}
              >
                Dismiss
              </Button>
            </span>
          </span>
        </FormAlert>
      ) : null}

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

      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Files to attach">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-background py-0.5 pr-0.5 pl-2 text-xs"
            >
              <Paperclip className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{file.name}</span>
              <span className="shrink-0 text-muted-foreground">{formatFileSize(file.size)}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => setFiles(files.filter((_, i) => i !== index))}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {fileError ? (
        <p role="alert" className="text-sm text-destructive">
          {fileError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton pending={pending} pendingLabel="Saving…" disabled={uploading}>
          {type === "agent" ? "Save reply" : "Add note"}
        </SubmitButton>
        <label
          className={cn(
            buttonVariants({ variant: "outline" }),
            "cursor-pointer has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            pickerDisabled && "pointer-events-none opacity-50",
          )}
        >
          <Paperclip data-icon="inline-start" aria-hidden="true" />
          Attach files
          <input
            type="file"
            multiple
            accept={ACCEPT_ATTRIBUTE}
            className="sr-only"
            disabled={pickerDisabled}
            onChange={onPickFiles}
            aria-describedby="reply-files-hint"
          />
        </label>
        <span id="reply-files-hint" className="text-xs text-muted-foreground">
          {ALLOWED_FILES_HINT} Up to {MAX_ATTACHMENTS} per message.
        </span>
        {uploading ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Uploading files…
          </span>
        ) : null}
      </div>
    </form>
  );
}
