import "server-only";

import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { type CurrentUser, requireUser } from "@/features/auth/queries";
import { logDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import { onboardingPath } from "./onboarding";
import type { WorkspaceRole } from "./roles";

// All reads use the user's own Supabase client, so Row Level Security decides
// what comes back: a workspace you're not a member of simply doesn't exist.

export type Workspace = Database["public"]["Tables"]["workspaces"]["Row"];
export type WorkspaceSummary = {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
  onboardingDone: boolean;
};
export type Member = Database["public"]["Functions"]["get_workspace_members"]["Returns"][number];
export type PendingInvitation = {
  id: string;
  email: string;
  role: WorkspaceRole;
  expiresAt: string;
  createdAt: string;
};

function fail(context: string, error: { code?: string; message?: string }): never {
  // Details stay in the server log; the error page shows a generic message.
  logDbError(context, error);
  throw new Error("Could not load workspace data");
}

/** Every workspace the user belongs to, by name. */
export const getMyWorkspaces = cache(async (user: CurrentUser): Promise<WorkspaceSummary[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspace:workspaces!inner(id, name, slug, onboarding_completed_at)")
    .eq("user_id", user.id);
  if (error) fail("getMyWorkspaces", error);

  return data
    .map(({ role, workspace }) => ({
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role,
      onboardingDone: workspace.onboarding_completed_at !== null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

/** The workspace with this address and the user's role in it, or null if they aren't a member. */
export const getWorkspaceForUser = cache(
  async (
    user: CurrentUser,
    slug: string,
  ): Promise<{ workspace: Workspace; role: WorkspaceRole } | null> => {
    if (slug.length > 40) return null;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("workspaces")
      .select("*, membership:workspace_members!inner(role)")
      .eq("slug", slug.toLowerCase())
      .eq("membership.user_id", user.id)
      .maybeSingle();
    if (error) fail("getWorkspaceForUser", error);
    if (!data) return null;

    const { membership, ...workspace } = data;
    const role = membership[0]?.role;
    return role ? { workspace, role } : null;
  },
);

/**
 * For workspace pages: the signed-in user, the workspace and their role.
 * Redirects to log in when signed out; 404 when the workspace isn't theirs
 * (the same answer as a workspace that doesn't exist, so nothing leaks).
 */
export async function requireWorkspace(slug: string, pathname: string) {
  const user = await requireUser(pathname);
  const result = await getWorkspaceForUser(user, slug);
  if (!result) notFound();
  return { user, ...result };
}

/**
 * For onboarding steps: like requireWorkspace, but only for the owner of a
 * workspace that isn't set up yet. Everyone else goes to the workspace.
 */
export async function requireOnboardingWorkspace(slug: string, step: "team" | "basics") {
  const result = await requireWorkspace(slug, onboardingPath(slug, step));
  if (result.role !== "owner" || result.workspace.onboarding_completed_at !== null) {
    redirect(`/w/${result.workspace.slug}`);
  }
  return result;
}

/** Members with name and email, owners first. Only members can call it. */
export async function getMembers(workspaceId: string): Promise<Member[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_workspace_members", {
    p_workspace_id: workspaceId,
  });
  if (error) fail("getMembers", error);
  return data;
}

/** Invitations not yet accepted, revoked or expired. RLS shows them to owners and admins only. */
export async function getPendingInvitations(workspaceId: string): Promise<PendingInvitation[]> {
  await io(); // reads the clock: request-time work, never prerendered
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_invitations")
    .select("id, email, role, expires_at, created_at")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) fail("getPendingInvitations", error);

  return data.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  }));
}

export type InvitationPreview =
  Database["public"]["Functions"]["get_invitation"]["Returns"][number];

/** What an invite link points to, or null if the token matches nothing. Works signed out. */
export async function getInvitation(token: string): Promise<InvitationPreview | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  // The Supabase client checks the session's expiry (reads the clock): this
  // runs per request, never at prerender time. The invite page calls this
  // alongside getCurrentUser, so it can't rely on that function's io().
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invitation", { p_token: token });
  if (error) fail("getInvitation", error);
  return data[0] ?? null;
}
