import { expect, test } from "@playwright/test";

import { formReady } from "./helpers/forms";

// Form behavior and route protection that need no auth server, so these run
// everywhere. The full email flows are in auth-flow.spec.ts (CI only).

test("signed-out visitors are sent from private pages to log in", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);

  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/login\?next=%2Fonboarding$/);

  await page.goto("/onboarding/acme/team");
  await expect(page).toHaveURL(/\/login\?next=%2Fonboarding%2Facme%2Fteam$/);

  await page.goto("/w/acme/tickets?status=open");
  await expect(page).toHaveURL(/\/login\?next=%2Fw%2Facme%2Ftickets%3Fstatus%3Dopen$/);
});

test("log in shows validation errors when submitted empty", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Enter your email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
});

test("sign up checks the fields before sending anything", async ({ page }) => {
  await page.goto("/signup");
  await formReady(page, "Create account");
  await page.getByLabel("Full name").fill("Ada Lovelace");
  await page.getByLabel("Work email").fill("not-an-email");
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
});

test("log in links to password reset", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();
});

test("an invalid email link explains what happened", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=not-a-real-token&type=email");
  await expect(page).toHaveURL(/\/login\?error=link_invalid$/);
  await expect(page.getByText(/invalid or has expired/)).toBeVisible();
});

test("reset password without a valid link offers a new one", async ({ page }) => {
  await page.goto("/reset-password");
  await expect(page.getByText(/expired or was already used/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
    "href",
    "/forgot-password",
  );
});
