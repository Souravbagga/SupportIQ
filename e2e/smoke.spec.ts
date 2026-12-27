import { expect, test } from "@playwright/test";

import { expectNoSeriousA11yIssues } from "./helpers/a11y";

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/SupportIQ/);
});

test("a visitor can go from home to log in, sign up and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Log in to SupportIQ" })).toBeVisible();

  await page.getByRole("banner").getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible();

  await page.getByRole("banner").getByRole("link", { name: "SupportIQ" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("public pages have no serious accessibility issues", async ({ page }) => {
  for (const path of ["/", "/login", "/signup", "/forgot-password", "/reset-password"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Submit buttons start disabled until the page is ready; scan the ready page.
    await expect(page.locator('button[type="submit"]:disabled')).toHaveCount(0);
    await expectNoSeriousA11yIssues(page);
  }
});
