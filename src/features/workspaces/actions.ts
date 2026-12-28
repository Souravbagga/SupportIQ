"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/features/auth/queries";
import { type ActionResult, invalidInput } from "@/lib/action-result";
import { type DbErrorLike, dbErrorMessage, logDbError } from "@/lib/db-errors";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

import { toStoredBusinessHours } from "./business-hours";
import { onboardingPath } from "./onboarding";
import {
  businessHoursSchema,
  changeRoleSchema,
  createWorkspaceSchema,
  inviteSchema,
  supportBasicsSchema,
  updateWorkspaceSchema,
  userIdSchema,
  workspaceIdSchema,
} from "./schemas";
import { slugSchema } from "./slug";

// Every exported function here is a public endpoint. Each one checks the
// session, validates its input again, and then lets the database decide:
// RLS policies and the SQL functions refuse anything the user's role doesn't
// allow, whatever the UI showed.

type Failure = { ok: false; message: string };

const SIGNED_OUT: Failure = { ok: false, message: "Your session ended. Log in again." };
const NOT_ALLOWED: Failure = {
  ok: false,
  message: "You don't have permission to do that, or it was already changed.",
};
const SLUG_TAKEN = "That address is taken. Try another.";

function failure(action: string, error: DbErrorLike): Failure {
  logDbError(`workspaces.${action}`, error);
  return { ok: false, message: dbErrorMessage(error) };
}

const ids = z.object({ workspaceId: workspaceIdSchema });

export async function createWorkspace(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const parsed = createWorkspaceSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { name, slug, timezone } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_workspace", {
    p_name: name,
    p_slug: slug,
    p_timezone: timezone,
  });
  if (error?.code === "23505") {
    return { ok: false, message: SLUG_TAKEN, fieldErrors: { slug: [SLUG_TAKEN] } };
  }
  if (error) return failure("createWorkspace", error);

  // Next onboarding step: invite the team.
  redirect(onboardingPath(data.slug, "team"));
}

/**
 * The last onboarding step: saves business hours, brand colour and website,
 * marks onboarding done, and opens the workspace.
 */
export async function completeOnboarding(
  workspaceId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const parsed = supportBasicsSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return NOT_ALLOWED;
  const { businessHours, brandColor, websiteUrl } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({
      business_hours: toStoredBusinessHours(businessHours),
      brand_color: brandColor,
      website_url: websiteUrl === "" ? null : websiteUrl,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", id.data)
    .select("slug")
    .maybeSingle();
  if (error) return failure("completeOnboarding", error);
  if (!data) return NOT_ALLOWED;

  redirect(`/w/${data.slug}`);
}

export async function saveBusinessHours(
  workspaceId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const parsed = businessHoursSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspaces")
    .update({ business_hours: toStoredBusinessHours(parsed.data.businessHours) })
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error) return failure("saveBusinessHours", error);
  if (!data) return NOT_ALLOWED;

  refresh();
  return { ok: true, message: "Business hours saved." };
}

/** Live check for the address field. The database's unique index is the real guard. */
export async function checkSlugAvailable(
  slug: unknown,
): Promise<{ available: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { available: false, message: "Log in again to check." };
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return { available: false, message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_workspace_slug_available", {
    p_slug: parsed.data,
  });
  if (error) {
    logDbError("workspaces.checkSlugAvailable", error);
    return { available: false, message: "Couldn't check right now." };
  }
  return data ? { available: true } : { available: false, message: SLUG_TAKEN };
}

export async function updateWorkspace(workspaceId: unknown, input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const parsed = updateWorkspaceSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id.success) return NOT_ALLOWED;
  const { name, slug, timezone, brandColor, websiteUrl } = parsed.data;

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("id", id.data)
    .maybeSingle();

  // RLS lets only owners and admins update; anyone else updates zero rows.
  const { data, error } = await supabase
    .from("workspaces")
    .update({
      name,
      slug,
      timezone,
      brand_color: brandColor,
      website_url: websiteUrl === "" ? null : websiteUrl,
    })
    .eq("id", id.data)
    .select("slug")
    .maybeSingle();
  if (error?.code === "23505") {
    return { ok: false, message: SLUG_TAKEN, fieldErrors: { slug: [SLUG_TAKEN] } };
  }
  if (error) return failure("updateWorkspace", error);
  if (!data) return NOT_ALLOWED;

  // The address is part of every URL: move the user to the new one.
  if (before && before.slug !== data.slug) redirect(`/w/${data.slug}/settings`);
  refresh();
  return { ok: true, message: "Workspace saved." };
}

/**
 * Creates an invitation and returns its link. Inviting the same email again
 * replaces the old link. The raw token exists only in this response: the
 * database stores a hash of it.
 */
export async function inviteMember(
  workspaceId: unknown,
  input: unknown,
): Promise<ActionResult<{ inviteUrl: string; email: string }>> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const id = workspaceIdSchema.safeParse(workspaceId);
  if (!id.success) return NOT_ALLOWED;
  const { email, role } = parsed.data;

  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("create_invitation", {
    p_workspace_id: id.data,
    p_email: email,
    p_role: role,
  });
  if (error?.hint === "already_member") {
    return { ok: false, message: error.message, fieldErrors: { email: [error.message] } };
  }
  if (error) return failure("inviteMember", error);

  refresh();
  const inviteUrl = new URL(`/invite/${token}`, publicEnv.NEXT_PUBLIC_APP_URL).toString();
  return { ok: true, message: "Invite link created.", data: { inviteUrl, email } };
}

export async function revokeInvitation(
  workspaceId: unknown,
  invitationId: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const parsed = z
    .object({ workspaceId: workspaceIdSchema, invitationId: z.uuid() })
    .safeParse({ workspaceId, invitationId });
  if (!parsed.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", parsed.data.invitationId)
    .eq("workspace_id", parsed.data.workspaceId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .select("id");
  if (error) return failure("revokeInvitation", error);
  if (data.length === 0) return NOT_ALLOWED;

  refresh();
  return { ok: true, message: "Invitation revoked. The link no longer works." };
}

export async function changeMemberRole(
  workspaceId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = ids.safeParse({ workspaceId });
  const parsed = changeRoleSchema.safeParse(input);
  if (!id.success || !parsed.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .update({ role: parsed.data.role })
    .eq("workspace_id", id.data.workspaceId)
    .eq("user_id", parsed.data.userId)
    .select("user_id");
  if (error) return failure("changeMemberRole", error);
  if (data.length === 0) return NOT_ALLOWED;

  refresh();
  return { ok: true, message: "Role updated." };
}

export async function removeMember(workspaceId: unknown, userId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const target = userIdSchema.safeParse(userId);
  if (!id.success || !target.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", id.data)
    .eq("user_id", target.data)
    .select("user_id");
  if (error) return failure("removeMember", error);
  if (data.length === 0) return NOT_ALLOWED;

  refresh();
  return { ok: true, message: "Member removed." };
}

/** Leave a workspace. The last owner can't: they transfer ownership first. */
export async function leaveWorkspace(workspaceId: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  if (!id.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", id.data)
    .eq("user_id", user.id)
    .select("user_id");
  if (error) return failure("leaveWorkspace", error);
  if (data.length === 0) return NOT_ALLOWED;

  redirect("/app");
}

export async function transferOwnership(
  workspaceId: unknown,
  userId: unknown,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const id = workspaceIdSchema.safeParse(workspaceId);
  const target = userIdSchema.safeParse(userId);
  if (!id.success || !target.success) return NOT_ALLOWED;

  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_ownership", {
    p_workspace_id: id.data,
    p_new_owner: target.data,
  });
  if (error) return failure("transferOwnership", error);

  refresh();
  return { ok: true, message: "Ownership transferred. You're now an admin." };
}

/** Joins the workspace an invite link points to, then opens it. */
export async function acceptInvitation(token: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const parsed = z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .safeParse(token);
  if (!parsed.success) return { ok: false, message: "This invitation is no longer valid." };

  const supabase = await createClient();
  const { data: slug, error } = await supabase.rpc("accept_invitation", { p_token: parsed.data });
  if (error) return failure("acceptInvitation", error);

  redirect(`/w/${slug}`);
}
