import { expect, test } from "./fixtures";

import { expectNoSeriousA11yIssues } from "./helpers/a11y";
import { field, text } from "./helpers/auth";
import { formReady } from "./helpers/forms";
import { createWorkspace, newTicket } from "./helpers/support";

// Customers end to end: add one by hand, refuse a duplicate email, log a
// ticket from their profile, edit and tag them, find them in the directory,
// and delete them with their tickets. Needs the local Supabase stack, so CI
// only (D-019).
test.skip(!process.env.E2E_SUPABASE, "Needs the local Supabase stack (runs in CI)");
test.describe.configure({ timeout: 180_000 });
test.skip(({ isMobile }) => isMobile, "Desktop only");

test("add, work with, find and delete a customer", async ({ page }) => {
  const base = await createWorkspace(page);

  // 1. The directory starts empty and says how customers arrive.
  await page.goto(base);
  await page.getByRole("link", { name: "Customers" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(`${base}/customers`);
  await expect(text(page, "No customers yet")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 2. Add a customer by hand; an empty form explains what's needed.
  await page.getByRole("link", { name: "Add customer" }).click();
  await expect(page).toHaveURL(`${base}/customers/new`);
  await formReady(page, "Add customer");
  await page.getByRole("button", { name: "Add customer" }).click();
  await expect(text(page, "Give the customer's email, name, or both.")).toBeVisible();
  await field(page, "Name").fill("Pat Lee");
  await field(page, "Email").fill("pat@customer.test");
  await field(page, "Phone").fill("+1 555 0100");
  await page.getByRole("button", { name: "Add customer" }).click();
  await expect(page).toHaveURL(new RegExp(`${base}/customers/[0-9a-f-]{36}$`));
  const profile = new URL(page.url()).pathname;
  await expect(page.getByRole("heading", { level: 1, name: "Pat Lee" })).toBeVisible();
  await expect(text(page, "No tickets yet. Use New ticket to log one for them.")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 3. The same email (any case) can't be added twice.
  await page.goto(`${base}/customers/new`);
  await formReady(page, "Add customer");
  await field(page, "Email").fill("PAT@customer.test");
  await page.getByRole("button", { name: "Add customer" }).click();
  await expect(
    text(page, "There's already a customer with the email pat@customer.test."),
  ).toBeVisible();

  // 4. "New ticket" on the profile logs a ticket for this customer.
  await page.goto(profile);
  await page.getByRole("link", { name: "New ticket" }).click();
  await expect(page).toHaveURL(/\/tickets\/new\?customer=/);
  await formReady(page, "Create ticket");
  await expect(text(page, "Change customer")).toBeVisible();
  await expect(field(page, "Email")).toHaveCount(0);
  await field(page, "Subject").fill("Invoice is wrong");
  await field(page, "What the customer needs").fill("The invoice shows two seats.");
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(page).toHaveURL(`${base}/tickets/1`);
  await field(page, "Add a tag").fill("Billing issue");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove tag Billing issue" })).toBeVisible();

  // The ticket's customer card leads back to the profile, which lists the ticket.
  await page.getByRole("link", { name: "View profile" }).click();
  await expect(page).toHaveURL(profile);
  const tickets = page.getByRole("region", { name: /Tickets/ }).filter({ visible: true });
  await expect(page.getByRole("heading", { name: "Tickets (1)" })).toBeVisible();
  await expect(tickets.getByRole("link", { name: /#1 Invoice is wrong/ })).toBeVisible();
  const activity = page
    .getByRole("list", { name: "Activity, newest first" })
    .filter({ visible: true });
  await expect(activity.getByText("Avery Agent created the ticket")).toBeVisible();
  await expect(activity.getByText("Pat Lee wrote")).toBeVisible();

  // 5. Edit details and notes; they're saved.
  await formReady(page, "Save changes");
  await field(page, "Phone").fill("+1 555 0199");
  await field(page, "Notes").fill("Prefers email.");
  await expect(text(page, "Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(text(page, "Customer saved.")).toBeVisible();
  await page.reload();
  await expect(field(page, "Phone")).toHaveValue("+1 555 0199");
  await expect(field(page, "Notes")).toHaveValue("Prefers email.");

  // 6. Tag the customer.
  await field(page, "Add a tag").fill("VIP");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove tag VIP" })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 7. A ticket for a new name adds a second customer; search and filter find each.
  await newTicket(page, base, {
    email: "",
    name: "Sam Rivera",
    subject: "Can't log in",
    message: "Password reset email never arrives.",
    priority: "Normal",
  });
  await expect(page).toHaveURL(`${base}/tickets/2`);

  await page.goto(`${base}/customers`);
  await expect(text(page, "Showing 1–2 of 2")).toBeVisible();
  const list = page.getByRole("region", { name: "Customer list" }).filter({ visible: true });
  await expect(list.getByRole("link", { name: /Pat Lee/ })).toContainText("1 ticket");
  await expect(list.getByRole("link", { name: /Sam Rivera/ })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await field(page, "Search by name or email").fill("customer.test");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(`${base}/customers?q=customer.test`);
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();
  await expect(list.getByRole("link", { name: /Pat Lee/ })).toBeVisible();

  await page.getByRole("link", { name: "Clear search and filter" }).first().click();
  await expect(page).toHaveURL(`${base}/customers`);
  await field(page, "Filter by tag").selectOption({ label: "VIP" });
  await expect(page).toHaveURL(/\/customers\?tag=/);
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();

  await field(page, "Search by name or email").fill("nobody-like-this");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(text(page, "No customers match")).toBeVisible();

  // 8. Deleting the customer removes their tickets too.
  await page.goto(profile);
  await page.getByRole("button", { name: "Delete customer" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(/Their ticket, with every message and file, will be deleted too/),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Delete customer" }).click();
  await expect(page).toHaveURL(`${base}/customers`);
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();
  await expect(list.getByRole("link", { name: /Pat Lee/ })).toBeHidden();

  await page.goto(`${base}/tickets/1`);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
