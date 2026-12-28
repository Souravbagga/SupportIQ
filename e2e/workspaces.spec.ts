import { type Page, expect, test } from "@playwright/test";

import { PASSWORD, field, logIn, submitSignUpAndConfirm, text, uniqueEmail } from "./helpers/auth";
import { expectNoSeriousA11yIssues } from "./helpers/a11y";
import { formReady } from "./helpers/forms";

// Workspaces end to end: create one, invite a teammate by link, they sign up
// from the link and join, roles limit what they can do, outsiders get a 404.
// Needs the local Supabase stack (real emails), so CI only (D-019).
test.skip(!process.env.E2E_SUPABASE, "Needs the local Supabase stack (runs in CI)");
test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "Desktop only");

/** Log out from inside a workspace (the user menu at the bottom of the sidebar). */
async function logOutFromWorkspace(page: Page, name: string) {
  await page.getByRole("button", { name: `Account menu for ${name}` }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test("create a workspace, invite a teammate, they join as an agent", async ({ page }) => {
  const ownerEmail = uniqueEmail("owner");
  const agentEmail = uniqueEmail("agent");
  const workspaceName = `Acme ${Date.now().toString(36)}`;

  // 1. The owner signs up and lands on onboarding.
  await page.goto("/signup");
  await submitSignUpAndConfirm(page, ownerEmail, "Olive Owner");
  await expect(page).toHaveURL(/\/onboarding$/);

  // 2. Creates a workspace; the address follows the name.
  await formReady(page, "Create workspace");
  await field(page, "Workspace name").fill(workspaceName);
  const slug = workspaceName.toLowerCase().replace(" ", "-");
  await expect(field(page, "Workspace address")).toHaveValue(slug);
  await expect(text(page, /Available/)).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole("button", { name: "Create workspace" }).click();

  // 3. Onboarding: invite a teammate as an agent and copy the link.
  await expect(page).toHaveURL(new RegExp(`/onboarding/${slug}/team$`));
  await formReady(page, "Create invite link");
  await field(page, "Email").fill(agentEmail);
  await page.getByRole("button", { name: "Create invite link" }).click();
  const linkField = field(page, `Invite link for ${agentEmail}`);
  await expect(linkField).toBeVisible();
  const inviteUrl = await linkField.inputValue();
  expect(inviteUrl).toMatch(/\/invite\/[0-9a-f]{64}$/);
  await expect(text(page, "Invited (1)")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // Leaving now and coming back resumes at this step.
  await page.goto("/app");
  await expect(page).toHaveURL(new RegExp(`/onboarding/${slug}/team$`));
  await page.getByRole("link", { name: "Continue" }).click();

  // 4. Support basics: open on Saturdays too, then finish.
  await expect(page).toHaveURL(new RegExp(`/onboarding/${slug}/basics$`));
  await formReady(page, "Finish setup");
  await expectNoSeriousA11yIssues(page);
  await field(page, "Saturday", { exact: true }).check();
  await field(page, "Saturday opens").fill("10:00");
  await field(page, "Saturday closes").fill("14:00");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));
  await expect(page.getByRole("heading", { level: 1, name: workspaceName })).toBeVisible();
  await expect(text(page, "3 of 3 done")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // Settings show the saved hours; setup can't be reopened.
  await page.goto(`/w/${slug}/settings`);
  await expect(field(page, "Saturday closes")).toHaveValue("14:00");
  await expectNoSeriousA11yIssues(page);
  await page.goto(`/onboarding/${slug}/basics`);
  await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));
  await logOutFromWorkspace(page, "Olive Owner");

  // 5. The teammate opens the link signed out and creates an account from it.
  await page.goto(inviteUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: `Join ${workspaceName}` }),
  ).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole("link", { name: "Create an account" }).click();
  await submitSignUpAndConfirm(page, agentEmail, "Andy Agent");

  // 6. Confirming the email brings them back to the invite; they join.
  await expect(page).toHaveURL(/\/invite\/[0-9a-f]{64}$/);
  await formReady(page, `Join ${workspaceName}`);
  await expectNoSeriousA11yIssues(page);
  await page.getByRole("button", { name: `Join ${workspaceName}` }).click();
  await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));
  await expect(text(page, "You're an agent of this workspace.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Getting started" })).toHaveCount(0);

  // 7. An agent skips onboarding and the checklist; sees settings and team read-only.
  await page.goto(`/w/${slug}/settings`);
  await expect(text(page, "Only owners and admins can change these settings.")).toBeVisible();
  await expect(field(page, "Workspace name")).toBeDisabled();
  await page.goto(`/w/${slug}/settings/members`);
  await expect(text(page, "Members (2)")).toBeVisible();
  await expectNoSeriousA11yIssues(page);
  await expect(page.getByRole("button", { name: "Create invite link" })).toHaveCount(0);

  // 8. The used link no longer works.
  await page.goto(inviteUrl);
  await expect(
    page.getByRole("heading", { level: 1, name: "Invitation not available" }),
  ).toBeVisible();
  await page.goto(`/w/${slug}`);
  await logOutFromWorkspace(page, "Andy Agent");

  // 9. The owner promotes the agent to admin.
  await logIn(page, ownerEmail, PASSWORD);
  await expect(page).toHaveURL(new RegExp(`/w/${slug}$`));
  await page.goto(`/w/${slug}/settings/members`);
  await page.getByLabel("Role for Andy Agent").selectOption("admin");
  await expect(text(page, "Role updated.")).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test("people outside a workspace get a 404", async ({ page }) => {
  await page.goto("/signup");
  await submitSignUpAndConfirm(page, uniqueEmail("outsider"), "Otto Outsider");
  await expect(page).toHaveURL(/\/onboarding$/);

  // Someone else's workspace looks exactly like one that doesn't exist.
  await page.goto("/w/no-such-workspace-here");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await page.goto(`/invite/${"0".repeat(64)}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Invitation not available" }),
  ).toBeVisible();
});
