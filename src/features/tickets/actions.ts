"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/features/auth/queries";
import { type ActionResult, invalidInput } from "@/lib/action-result";
import { type DbErrorLike, dbErrorMessage, logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import {
  ALLOWED_CONTENT_TYPES,
  ATTACHMENTS_BUCKET,
  contentTypeFor,
  isAttachmentPathFor,
  MAX_ATTACHMENT_BYTES,
  uploadedFilesSchema,
} from "./attachments";
import { escapeLike } from "./inbox";
import {
  categoryFormSchema,
  categoryIdSchema,
  createTicketSchema,
  messageSchema,
  tagIdSchema,
  tagNameSchema,
  ticketChangeSchema,
  ticketIdSchema,
  ticketVersionSchema,
} from "./schemas";

// Every exported function here is a public endpoint: each checks the session
// and validates its input again. The database decides the rest (RLS, column
// privileges and create_ticket()'s own checks), whatever the UI showed.

type Failure = { ok: false; message: string };

const SIGNED_OUT: Failure = { ok: false, message: "Your session ended. Log in again." };
const STALE_CHOICE =
  "A category or teammate you picked no longer exists. Refresh the page and try again.";

function failure(action: string, error: DbErrorLike): Failure {
  logDbError(`tickets.${action}`, error);
  // 23503: a chosen category or assignee was removed (or isn't in this workspace).
  if (error.code === "23503") return { ok: false, message: STALE_CHOICE };
  return { ok: false, message: dbErrorMessage(error) };
}

const workspaceIdSchema = z.uuid();

/** Logs a ticket by hand (a call, an email) and opens it. */
export async function createTicket(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return { ok: false, message: "This workspace wasn't found." };
  const ticket = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_ticket", {
    p_workspace_id: id.data,
    p_subject: ticket.subject,
    p_message: ticket.message,
    p_priority: ticket.priority,
    ...(ticket.customerName ? { p_customer_name: ticket.customerName } : {}),
    ...(ticket.customerEmail ? { p_customer_email: ticket.customerEmail } : {}),
    ...(ticket.categoryId ? { p_category_id: ticket.categoryId } : {}),
    ...(ticket.assigneeId ? { p_assignee_id: ticket.assigneeId } : {}),
  });
  if (error) return failure("createTicket", error);
  const created = data[0];
  if (!created) return { ok: false, message: dbErrorMessage({}) };

  const { data: workspace, error: slugError } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("id", id.data)
    .single();
  if (slugError) return failure("createTicket.slug", slugError);

  redirect(`/w/${workspace.slug}/tickets/${created.ticket_number}`);
}

const CONFLICT: Failure = {
  ok: false,
  message: "Someone else changed this ticket a moment ago. Refresh the page to see their change.",
};
const NOT_FOUND: Failure = {
  ok: false,
  message: "This ticket wasn't found. It may have been deleted.",
};

/** The ticket's workspace and conversation, if the user can see it (RLS). */
async function findTicket(supabase: Awaited<ReturnType<typeof createClient>>, ticketId: string) {
  const { data, error } = await supabase
    .from("tickets")
    .select("id, workspace_id, conversation_id, version")
    .eq("id", ticketId)
    .maybeSingle();
  return { ticket: data, error };
}

/**
 * Changes one field of a ticket, but only if nobody else changed the ticket
 * since the agent loaded it (same version). Otherwise nothing is saved and the
 * agent is asked to refresh.
 */
export async function updateTicket(
  ticketId: unknown,
  version: unknown,
  change: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = ticketIdSchema.safeParse(ticketId);
  const seen = ticketVersionSchema.safeParse(version);
  const parsed = ticketChangeSchema.safeParse(change);
  if (!id.success || !seen.success || !parsed.success) {
    return { ok: false, message: "That change isn't valid. Refresh the page and try again." };
  }

  const values = (() => {
    switch (parsed.data.field) {
      case "status":
        return { status: parsed.data.value };
      case "priority":
        return { priority: parsed.data.value };
      case "categoryId":
        return { category_id: parsed.data.value };
      case "assigneeId":
        return { assignee_id: parsed.data.value };
    }
  })();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .update(values)
    .eq("id", id.data)
    .eq("version", seen.data)
    .select("id")
    .maybeSingle();
  if (error) return failure("updateTicket", error);
  if (!data) {
    const { ticket } = await findTicket(supabase, id.data);
    return ticket ? CONFLICT : NOT_FOUND;
  }

  refresh();
  return { ok: true };
}

/** Saves an agent reply or an internal note on the ticket's conversation. */
export async function sendMessage(
  ticketId: unknown,
  input: unknown,
): Promise<ActionResult<{ messageId: string; workspaceId: string }>> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = ticketIdSchema.safeParse(ticketId);
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return NOT_FOUND;

  const supabase = await createClient();
  const { ticket, error: findError } = await findTicket(supabase, id.data);
  if (findError) return failure("sendMessage.find", findError);
  if (!ticket) return NOT_FOUND;

  const { data: message, error } = await supabase
    .from("messages")
    .insert({
      workspace_id: ticket.workspace_id,
      conversation_id: ticket.conversation_id,
      type: parsed.data.type,
      body: parsed.data.body,
    })
    .select("id")
    .single();
  if (error) return failure("sendMessage", error);

  refresh();
  return {
    ok: true,
    message: parsed.data.type === "agent" ? "Reply saved." : "Internal note added.",
    // The composer uploads any attached files into this message's folder.
    data: { messageId: message.id, workspaceId: ticket.workspace_id },
  };
}

/** Puts a tag on the ticket, creating the tag if the workspace doesn't have it yet. */
export async function addTag(ticketId: unknown, name: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = ticketIdSchema.safeParse(ticketId);
  const parsed = tagNameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "" };
  if (!id.success) return NOT_FOUND;

  const supabase = await createClient();
  const { ticket, error: findError } = await findTicket(supabase, id.data);
  if (findError) return failure("addTag.find", findError);
  if (!ticket) return NOT_FOUND;

  const findTag = () =>
    supabase
      .from("tags")
      .select("id")
      .eq("workspace_id", ticket.workspace_id)
      .ilike("name", escapeLike(parsed.data))
      .maybeSingle();

  let { data: tag, error: tagError } = await findTag();
  if (tagError) return failure("addTag.findTag", tagError);
  if (!tag) {
    const created = await supabase
      .from("tags")
      .insert({ workspace_id: ticket.workspace_id, name: parsed.data })
      .select("id")
      .single();
    if (created.error?.code === "23505") {
      // A teammate created the same tag at the same moment: use theirs.
      ({ data: tag, error: tagError } = await findTag());
      if (tagError) return failure("addTag.findTag", tagError);
    } else if (created.error) {
      return failure("addTag.create", created.error);
    } else {
      tag = created.data;
    }
  }
  if (!tag) return { ok: false, message: dbErrorMessage({}) };

  const { error } = await supabase
    .from("ticket_tags")
    .insert({ workspace_id: ticket.workspace_id, ticket_id: ticket.id, tag_id: tag.id });
  // 23505: the ticket already has this tag, which is what was asked for.
  if (error && error.code !== "23505") return failure("addTag", error);

  refresh();
  return { ok: true };
}

export async function removeTag(ticketId: unknown, tagId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = ticketIdSchema.safeParse(ticketId);
  const tag = tagIdSchema.safeParse(tagId);
  if (!id.success || !tag.success) return NOT_FOUND;

  const supabase = await createClient();
  const { error } = await supabase
    .from("ticket_tags")
    .delete()
    .eq("ticket_id", id.data)
    .eq("tag_id", tag.data);
  if (error) return failure("removeTag", error);

  refresh();
  return { ok: true };
}

const messageIdSchema = z.uuid();

/**
 * Saves the files the browser just uploaded for one of the user's own
 * messages. Nothing about the files is trusted from the browser except their
 * display names: the server checks each path belongs to that message, then
 * reads the real size and type from storage.
 */
export async function recordAttachments(messageId: unknown, files: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = messageIdSchema.safeParse(messageId);
  const parsed = uploadedFilesSchema.safeParse(files);
  const invalid: Failure = { ok: false, message: "Those files couldn't be attached." };
  if (!id.success || !parsed.success) return invalid;

  const supabase = await createClient();
  const { data: message, error: messageError } = await supabase
    .from("messages")
    .select("id, workspace_id, author_user_id")
    .eq("id", id.data)
    .maybeSingle();
  if (messageError) return failure("recordAttachments.message", messageError);
  // Only the person who wrote the message adds files to it.
  if (!message || message.author_user_id !== user.id) return invalid;
  if (
    !parsed.data.every((file) => isAttachmentPathFor(file.path, message.workspace_id, message.id))
  ) {
    return invalid;
  }

  // A retry may send files that were already saved: skip those.
  const { data: existing, error: existingError } = await supabase
    .from("attachments")
    .select("storage_path")
    .eq("message_id", message.id);
  if (existingError) return failure("recordAttachments.existing", existingError);
  const saved = new Set(existing.map((row) => row.storage_path));
  const toSave = parsed.data.filter((file) => !saved.has(file.path));
  if (toSave.length === 0) return { ok: true };

  const storage = supabase.storage.from(ATTACHMENTS_BUCKET);
  const rows = [];
  for (const file of toSave) {
    const { data: info, error } = await storage.info(file.path);
    if (error || !info) {
      console.error(`[storage] recordAttachments.info failed: ${error?.message}`);
      return { ok: false, message: `${file.name} wasn't found in storage. Attach it again.` };
    }
    const size = info.size ?? 0;
    const contentType = info.contentType ?? "";
    if (
      size < 1 ||
      size > MAX_ATTACHMENT_BYTES ||
      !ALLOWED_CONTENT_TYPES.has(contentType) ||
      contentTypeFor(file.name) !== contentType
    ) {
      return { ok: false, message: `${file.name} can't be attached.` };
    }
    rows.push({
      workspace_id: message.workspace_id,
      message_id: message.id,
      storage_path: file.path,
      file_name: file.name,
      content_type: contentType,
      size_bytes: size,
    });
  }

  const { error } = await supabase.from("attachments").insert(rows);
  if (error) return failure("recordAttachments", error);

  refresh();
  return { ok: true };
}

const MANAGERS_ONLY: Failure = {
  ok: false,
  message: "Only owners and admins can change categories.",
};
const CATEGORY_GONE: Failure = {
  ok: false,
  message: "This category wasn't found. It may have been removed already.",
};

function categoryFailure(action: string, error: DbErrorLike, name?: string): Failure {
  if (error.code === "23505") {
    return { ok: false, message: `There's already a category called "${name}".` };
  }
  if (error.code === "42501") return MANAGERS_ONLY;
  return failure(action, error);
}

/** Adds a ticket category (owners and admins; the database checks the role). */
export async function createCategory(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const name = parsed.data.name;
  if (!id.success) return { ok: false, message: "This workspace wasn't found." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("ticket_categories")
    .insert({ workspace_id: id.data, name });
  if (error) return categoryFailure("createCategory", error, name);

  refresh();
  return { ok: true, message: `Category "${name}" added.` };
}

/** Renames a category. Tickets keep it: they point to the category, not its name. */
export async function renameCategory(categoryId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = categoryIdSchema.safeParse(categoryId);
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const name = parsed.data.name;
  if (!id.success) return CATEGORY_GONE;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ticket_categories")
    .update({ name })
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error) return categoryFailure("renameCategory", error, name);
  // RLS hides rows the user may not change: tell a member from a missing row.
  if (!data) return (await categoryExists(supabase, id.data)) ? MANAGERS_ONLY : CATEGORY_GONE;

  refresh();
  return { ok: true, message: "Category renamed." };
}

/** Removes a category. Its tickets stay, without a category. */
export async function deleteCategory(categoryId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = categoryIdSchema.safeParse(categoryId);
  if (!id.success) return CATEGORY_GONE;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ticket_categories")
    .delete()
    .eq("id", id.data)
    .select("name")
    .maybeSingle();
  if (error) return categoryFailure("deleteCategory", error);
  if (!data) return (await categoryExists(supabase, id.data)) ? MANAGERS_ONLY : CATEGORY_GONE;

  refresh();
  return { ok: true, message: `Category "${data.name}" removed.` };
}

async function categoryExists(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string,
) {
  const { data } = await supabase
    .from("ticket_categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  return Boolean(data);
}
