"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/features/auth/queries";
import { type ActionResult, invalidInput } from "@/lib/action-result";
import { type DbErrorLike, dbErrorMessage, logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { escapeLike } from "./inbox";
import {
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
export async function sendMessage(ticketId: unknown, input: unknown): Promise<ActionResult> {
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

  const { error } = await supabase.from("messages").insert({
    workspace_id: ticket.workspace_id,
    conversation_id: ticket.conversation_id,
    type: parsed.data.type,
    body: parsed.data.body,
  });
  if (error) return failure("sendMessage", error);

  refresh();
  return {
    ok: true,
    message: parsed.data.type === "agent" ? "Reply saved." : "Internal note added.",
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
