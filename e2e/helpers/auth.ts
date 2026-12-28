import { type Page, expect } from "@playwright/test";

import { formReady } from "./forms";
import { getAuthLink } from "./mailpit";

export const PASSWORD = "first-password-1";

// Next keeps recently visited pages mounted but hidden (instant back/forward),
// so the same label can exist twice. Only match what's on screen.
export function field(page: Page, label: string, options?: { exact?: boolean }) {
  return page.getByLabel(label, options).filter({ visible: true });
}

export function text(page: Page, content: string | RegExp) {
  return page.getByText(content).filter({ visible: true });
}

export function uniqueEmail(label: string) {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** Fills and sends the sign-up form on the current page, then opens the confirmation email's link. */
export async function submitSignUpAndConfirm(page: Page, email: string, fullName: string) {
  await formReady(page, "Create account");
  await field(page, "Full name").fill(fullName);
  await field(page, "Work email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(text(page, "Check your email")).toBeVisible();
  await page.goto(await getAuthLink(email, /confirm/i));
}

export async function logIn(page: Page, email: string, password: string) {
  await formReady(page, "Log in");
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}
