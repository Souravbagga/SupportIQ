import { expect, test } from "@playwright/test";

import { expectNoSeriousA11yIssues } from "./helpers/a11y";

test("home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(/SupportIQ/);
});

test("a visitor can go from home to log in and sign up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Log in to SupportIQ" })).toBeVisible();

  await page.getByRole("banner").getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible();

  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("in development, the login page links to the app preview", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Open app preview" }).click();
  await expect(page).toHaveURL(/\/dev\/ui\/shell$/);
  // The sidebar is inside the closed drawer on phones, so check the heading instead.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("home, log in and sign up have no serious accessibility issues", async ({ page }) => {
  for (const path of ["/", "/login", "/signup"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousA11yIssues(page);
  }
});
