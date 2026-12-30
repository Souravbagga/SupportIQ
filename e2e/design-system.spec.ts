import { expect, test } from "@playwright/test";

import { expectNoSeriousA11yIssues } from "./helpers/a11y";

// /dev/* previews exist in development and in CI (ENABLE_DEV_UI=1), not in production.

test.describe("design system preview", () => {
  test("shows the component sections and has no serious accessibility issues", async ({ page }) => {
    await page.goto("/dev/ui");
    await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Buttons" })).toBeVisible();
    await expectNoSeriousA11yIssues(page);
  });

  // The mouse rests on a button right after a click, so hover colours must
  // keep readable contrast too.
  for (const name of ["New ticket", "Secondary", "Outline", "Ghost", "Delete"]) {
    test(`"${name}" button keeps its contrast on hover`, async ({ page, isMobile }) => {
      test.skip(isMobile, "Touch screens have no hover");
      await page.goto("/dev/ui");
      await page.getByRole("button", { name, exact: true }).hover();
      await expectNoSeriousA11yIssues(page);
    });
  }

  test("form shows validation errors when submitted empty", async ({ page }) => {
    await page.goto("/dev/ui");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Enter at least 2 characters.")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
  });
});

test.describe("app layout preview", () => {
  test("has no serious accessibility issues", async ({ page }) => {
    await page.goto("/dev/ui/shell");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousA11yIssues(page);
  });

  test("desktop sidebar collapses to icons", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop only");
    await page.goto("/dev/ui/shell");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
  });

  test("mobile menu opens the navigation drawer", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Mobile only");
    await page.goto("/dev/ui/shell");
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Navigation" });
    await expect(drawer.getByRole("link", { name: "Dashboard" })).toBeVisible();
  });
});
