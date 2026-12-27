import { type Page, expect, test } from "@playwright/test";

import { formReady } from "./helpers/forms";
import { getAuthLink } from "./helpers/mailpit";

// The full sign-up and password-reset journeys, with real emails caught by
// Mailpit. They need the local Supabase stack, so they run in CI only (D-019).
test.skip(!process.env.E2E_SUPABASE, "Needs the local Supabase stack (runs in CI)");
// Each test waits for real emails, so allow more than the default 30 seconds.
test.describe.configure({ timeout: 90_000 });
// One browser is enough: these create users and send emails.
test.skip(({ isMobile }) => isMobile, "Desktop only");

const PASSWORD = "first-password-1";

// Next keeps recently visited pages mounted but hidden (instant back/forward),
// so the same label can exist twice. Only match what's on screen.
function field(page: Page, label: string, options?: { exact?: boolean }) {
  return page.getByLabel(label, options).filter({ visible: true });
}

function text(page: Page, content: string | RegExp) {
  return page.getByText(content).filter({ visible: true });
}

function uniqueEmail(label: string) {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUpAndConfirm(page: Page, email: string, fullName = "Ada Lovelace") {
  await page.goto("/signup");
  await formReady(page, "Create account");
  await field(page, "Full name").fill(fullName);
  await field(page, "Work email").fill(email);
  await field(page, "Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(text(page, "Check your email")).toBeVisible();

  await page.goto(await getAuthLink(email, /confirm/i));
  await expect(page).toHaveURL(/\/account$/);
}

async function logOut(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function logIn(page: Page, email: string, password: string) {
  await formReady(page, "Log in");
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("sign up, confirm by email, edit profile, log out and back in", async ({ page }) => {
  const email = uniqueEmail("signup");
  await signUpAndConfirm(page, email);

  // The profile row was created by the database trigger with the sign-up name.
  await expect(field(page, "Full name")).toHaveValue("Ada Lovelace");
  await expect(field(page, "Email")).toHaveValue(email);

  await formReady(page, "Change password");
  await field(page, "Full name").fill("Ada King");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(text(page, "Name saved.")).toBeVisible();
  await page.reload();
  await expect(field(page, "Full name")).toHaveValue("Ada King");

  // Changing the password needs the current one.
  await field(page, "Current password").fill("not-my-password");
  await field(page, "New password", { exact: true }).fill("changed-password-3");
  await field(page, "Repeat new password").fill("changed-password-3");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(text(page, "Your current password is incorrect.")).toBeVisible();
  await field(page, "Current password").fill(PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(text(page, /Password updated/)).toBeVisible();

  // Signed in: log in and sign up redirect to the account page.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/account$/);

  await logOut(page);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);

  await logIn(page, email, "wrong-password");
  await expect(text(page, "Email or password is incorrect.")).toBeVisible();
  await logIn(page, email, "changed-password-3");
  await expect(page).toHaveURL(/\/account$/);
});

test("log in returns to the page the visitor asked for", async ({ page }) => {
  const email = uniqueEmail("next");
  await signUpAndConfirm(page, email);
  await logOut(page);

  await page.goto("/login?next=%2Faccount%3Ffrom%3Dtest");
  await logIn(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/account\?from=test$/);
});

test("forgot password: reset by email, then log in with the new password", async ({ page }) => {
  const email = uniqueEmail("reset");
  await signUpAndConfirm(page, email);
  await logOut(page);

  await page.getByRole("link", { name: "Forgot password?" }).click();
  await formReady(page, "Send reset link");
  await field(page, "Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  const sent = text(page, /we.ve sent a\s+link/);
  await sent.waitFor({ timeout: 10_000 }).catch(() => {});
  // If the message is missing, report what the page showed instead.
  const shown = await page.getByRole("main").filter({ visible: true }).innerText();
  await expect(sent, `Forgot-password page showed: ${shown}`).toBeVisible();

  await page.goto(await getAuthLink(email, /reset/i));
  await expect(page).toHaveURL(/\/reset-password$/);
  await formReady(page, "Set new password");
  await field(page, "New password", { exact: true }).fill("second-password-2");
  await field(page, "Repeat new password").fill("second-password-2");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/account\?password=updated$/);
  await expect(text(page, "Your new password is saved.")).toBeVisible();

  await logOut(page);
  await logIn(page, email, PASSWORD);
  await expect(text(page, "Email or password is incorrect.")).toBeVisible();
  await logIn(page, email, "second-password-2");
  await expect(page).toHaveURL(/\/account$/);
});
