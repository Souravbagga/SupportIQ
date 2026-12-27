import { type Page, expect, test } from "@playwright/test";

import { getAuthLink } from "./helpers/mailpit";

// The full sign-up and password-reset journeys, with real emails caught by
// Mailpit. They need the local Supabase stack, so they run in CI only (D-019).
test.skip(!process.env.E2E_SUPABASE, "Needs the local Supabase stack (runs in CI)");
// One browser is enough: these create users and send emails.
test.skip(({ isMobile }) => isMobile, "Desktop only");

const PASSWORD = "first-password-1";

function uniqueEmail(label: string) {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUpAndConfirm(page: Page, email: string, fullName = "Ada Lovelace") {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(fullName);
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  await page.goto(await getAuthLink(email, /confirm/i));
  await expect(page).toHaveURL(/\/account$/);
}

async function logOut(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("sign up, confirm by email, edit profile, log out and back in", async ({ page }) => {
  const email = uniqueEmail("signup");
  await signUpAndConfirm(page, email);

  // The profile row was created by the database trigger with the sign-up name.
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Lovelace");
  await expect(page.getByLabel("Email")).toHaveValue(email);

  await page.getByLabel("Full name").fill("Ada King");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Name saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada King");

  // Changing the password needs the current one.
  await page.getByLabel("Current password").fill("not-my-password");
  await page.getByLabel("New password", { exact: true }).fill("changed-password-3");
  await page.getByLabel("Repeat new password").fill("changed-password-3");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Your current password is incorrect.")).toBeVisible();
  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText(/Password updated/)).toBeVisible();

  // Signed in: log in and sign up redirect to the account page.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/account$/);

  await logOut(page);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);

  await logIn(page, email, "wrong-password");
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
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
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/we.ve sent a\s+link/)).toBeVisible();

  await page.goto(await getAuthLink(email, /reset/i));
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByLabel("New password", { exact: true }).fill("second-password-2");
  await page.getByLabel("Repeat new password").fill("second-password-2");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/account\?password=updated$/);
  await expect(page.getByText("Your new password is saved.")).toBeVisible();

  await logOut(page);
  await logIn(page, email, PASSWORD);
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  await logIn(page, email, "second-password-2");
  await expect(page).toHaveURL(/\/account$/);
});
