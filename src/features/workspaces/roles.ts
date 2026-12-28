/**
 * Workspace roles and what each may do. The database enforces all of this
 * (RLS + functions); these helpers only decide what the UI offers.
 */

export const WORKSPACE_ROLES = ["owner", "admin", "agent"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

/** Roles that can be given by invite or role change. "owner" only moves by transfer. */
export const ASSIGNABLE_ROLES = ["admin", "agent"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: "Owner",
  admin: "Admin",
  agent: "Agent",
};

export const ROLE_DESCRIPTIONS: Record<WorkspaceRole, string> = {
  owner: "Full control, including transferring ownership.",
  admin: "Manages settings and the team.",
  agent: "Handles conversations and tickets.",
};

/** Owners and admins manage settings, members and invites. */
export function canManageWorkspace(role: WorkspaceRole) {
  return role === "owner" || role === "admin";
}

/** Whether `actor` may change the role of, or remove, a member with `target` role. */
export function canManageMember(actor: WorkspaceRole, target: WorkspaceRole) {
  if (actor === "owner") return target !== "owner";
  if (actor === "admin") return target !== "owner";
  return false;
}

export function canTransferOwnership(actor: WorkspaceRole) {
  return actor === "owner";
}
