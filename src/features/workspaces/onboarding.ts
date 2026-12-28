import type { WorkspaceRole } from "./roles";

/**
 * Onboarding after creating a workspace: invite the team, then the support
 * basics. Progress is read from the database (onboarding_completed_at), so a
 * refresh or a later visit picks up where the owner left off.
 */

export const ONBOARDING_STEPS = [
  { id: "workspace", label: "Create workspace" },
  { id: "team", label: "Invite your team" },
  { id: "basics", label: "Support basics" },
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]["id"];

export function onboardingPath(slug: string, step: Exclude<OnboardingStep, "workspace">) {
  return `/onboarding/${slug}/${step}`;
}

/** Only the owner finishes setup; people who join by invite go straight in. */
export function needsOnboarding(workspace: { role: WorkspaceRole; onboardingDone: boolean }) {
  return workspace.role === "owner" && !workspace.onboardingDone;
}
