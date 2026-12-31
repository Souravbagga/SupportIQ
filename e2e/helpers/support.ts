import { type Page, expect } from "@playwright/test";

import { field, submitSignUpAndConfirm, text, uniqueEmail } from "./auth";
import { formReady } from "./forms";

// Shared by the support specs (tickets, customers): a fresh agent with their
// own workspace, and logging a ticket by hand.

/** Signs up a new agent ("Avery Agent"), creates a workspace, returns its base path. */
export async function createWorkspace(page: Page) {
  await page.goto("/signup");
  await submitSignUpAndConfirm(page, uniqueEmail("agent"), "Avery Agent");
  await expect(page).toHaveURL(/\/onboarding$/);
  const name = `Desk ${Date.now().toString(36)}`;
  await formReady(page, "Create workspace");
  await field(page, "Workspace name").fill(name);
  await expect(text(page, /Available/)).toBeVisible();
  await page.getByRole("button", { name: "Create workspace" }).click();
  const slug = name.toLowerCase().replace(" ", "-");
  await expect(page).toHaveURL(new RegExp(`/onboarding/${slug}/team$`));
  return `/w/${slug}`;
}

/** Logs a ticket from the New ticket form. */
export async function newTicket(
  page: Page,
  base: string,
  ticket: { email: string; name: string; subject: string; message: string; priority: string },
) {
  await page.goto(`${base}/tickets/new`);
  await formReady(page, "Create ticket");
  await field(page, "Email").fill(ticket.email);
  await field(page, "Name").fill(ticket.name);
  await field(page, "Subject").fill(ticket.subject);
  await field(page, "What the customer needs").fill(ticket.message);
  await field(page, "Priority").selectOption({ label: ticket.priority });
  await page.getByRole("button", { name: "Create ticket" }).click();
}
