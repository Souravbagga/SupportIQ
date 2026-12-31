"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/features/auth/queries";
import { tagIdSchema, tagNameSchema } from "@/features/tickets/schemas";
import { findOrCreateTag } from "@/features/tickets/tags";
import { type ActionResult, invalidInput } from "@/lib/action-result";
import { type DbErrorLike, dbErrorMessage, logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

import { customerIdSchema, customerSchema } from "./schemas";

// Every exported function is a public endpoint: each checks the session and
// validates its input again. Row Level Security decides the rest: any member
// adds, edits and tags customers; only owners and admins delete them.

type Failure = { ok: false; message: string };
type Client = Awaited<ReturnType<typeof createClient>>;

const SIGNED_OUT: Failure = { ok: false, message: "Your session ended. Log in again." };
const NOT_FOUND: Failure = {
  ok: false,
  message: "This customer wasn't found. They may have been deleted.",
};

function failure(action: string, error: DbErrorLike): Failure {
  logDbError(`customers.${action}`, error);
  return { ok: false, message: dbErrorMessage(error) };
}

/** 23505 on customers is the one-email-per-workspace rule. */
function emailTaken(email: string | null) {
  return {
    ok: false as const,
    message: "Check the highlighted fields.",
    fieldErrors: { email: [`There's already a customer with the email ${email}.`] },
  };
}

async function findCustomer(supabase: Client, customerId: string) {
  return supabase.from("customers").select("id, workspace_id").eq("id", customerId).maybeSingle();
}

async function workspaceSlug(supabase: Client, workspaceId: string) {
  return supabase.from("workspaces").select("slug").eq("id", workspaceId).single();
}

/** Adds a customer by hand and opens their profile. */
export async function createCustomer(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = z.uuid().safeParse(workspaceId);
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return { ok: false, message: "This workspace wasn't found." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({ workspace_id: id.data, ...parsed.data })
    .select("id")
    .single();
  if (error?.code === "23505") return emailTaken(parsed.data.email);
  if (error) return failure("createCustomer", error);

  const { data: workspace, error: slugError } = await workspaceSlug(supabase, id.data);
  if (slugError) return failure("createCustomer.slug", slugError);
  redirect(`/w/${workspace.slug}/customers/${data.id}`);
}

/** Saves the profile's contact details and notes. */
export async function updateCustomer(customerId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = customerIdSchema.safeParse(customerId);
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .update(parsed.data)
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error?.code === "23505") return emailTaken(parsed.data.email);
  if (error) return failure("updateCustomer", error);
  if (!data) return NOT_FOUND;

  refresh();
  return { ok: true, message: "Customer saved." };
}

/**
 * Deletes a customer with all their conversations and tickets (owners and
 * admins only; the database checks the role). For privacy requests.
 */
export async function deleteCustomer(customerId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = customerIdSchema.safeParse(customerId);
  if (!id.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data: customer, error: findError } = await findCustomer(supabase, id.data);
  if (findError) return failure("deleteCustomer.find", findError);
  if (!customer) return NOT_FOUND;

  const { data, error } = await supabase
    .from("customers")
    .delete()
    .eq("id", customer.id)
    .select("id")
    .maybeSingle();
  if (error) return failure("deleteCustomer", error);
  // The customer exists (found above), so no row deleted means RLS refused.
  if (!data) return { ok: false, message: "Only owners and admins can delete customers." };

  const { data: workspace, error: slugError } = await workspaceSlug(
    supabase,
    customer.workspace_id,
  );
  if (slugError) return failure("deleteCustomer.slug", slugError);
  redirect(`/w/${workspace.slug}/customers`);
}

/** Tags the customer; a new name creates the tag (shared with tickets). */
export async function addCustomerTag(customerId: unknown, name: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = customerIdSchema.safeParse(customerId);
  const parsed = tagNameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "" };
  if (!id.success) return NOT_FOUND;

  const supabase = await createClient();
  const { data: customer, error: findError } = await findCustomer(supabase, id.data);
  if (findError) return failure("addCustomerTag.find", findError);
  if (!customer) return NOT_FOUND;

  const { tagId, error: tagError } = await findOrCreateTag(
    supabase,
    customer.workspace_id,
    parsed.data,
  );
  if (tagError) return failure("addCustomerTag.tag", tagError);
  if (!tagId) return { ok: false, message: dbErrorMessage({}) };

  const { error } = await supabase
    .from("customer_tags")
    .insert({ workspace_id: customer.workspace_id, customer_id: customer.id, tag_id: tagId });
  // 23505: the customer already has this tag, which is what was asked for.
  if (error && error.code !== "23505") return failure("addCustomerTag", error);

  refresh();
  return { ok: true };
}

export async function removeCustomerTag(
  customerId: unknown,
  tagId: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = customerIdSchema.safeParse(customerId);
  const tag = tagIdSchema.safeParse(tagId);
  if (!id.success || !tag.success) return NOT_FOUND;

  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_tags")
    .delete()
    .eq("customer_id", id.data)
    .eq("tag_id", tag.data);
  if (error) return failure("removeCustomerTag", error);

  refresh();
  return { ok: true };
}
