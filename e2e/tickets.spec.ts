import { type Page, expect, test } from "./fixtures";

import { field, submitSignUpAndConfirm, text, uniqueEmail } from "./helpers/auth";
import { expectNoSeriousA11yIssues } from "./helpers/a11y";
import { formReady } from "./helpers/forms";

// Inbox and tickets end to end: log a ticket by hand, reply, add a note,
// change status, tag it, find it again, and two agents can't overwrite each
// other. Needs the local Supabase stack (real sign-up), so CI only (D-019).
test.skip(!process.env.E2E_SUPABASE, "Needs the local Supabase stack (runs in CI)");
test.describe.configure({ timeout: 180_000 });
test.skip(({ isMobile }) => isMobile, "Desktop only");

async function createWorkspace(page: Page) {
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

async function newTicket(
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

const timeline = (page: Page) =>
  page.getByRole("list", { name: "Conversation and history" }).filter({ visible: true });

test("log a ticket, work it, and find it in the inbox", async ({ page, context }) => {
  const base = await createWorkspace(page);

  // 1. An empty inbox says how tickets arrive.
  await page.goto(`${base}/inbox`);
  await expect(text(page, "No tickets yet")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 2. Log a ticket by hand; it opens as #1 with the customer's message.
  await page.getByRole("link", { name: "New ticket" }).click();
  await expect(page).toHaveURL(`${base}/tickets/new`);
  await formReady(page, "Create ticket");
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(text(page, "Enter a subject.")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await newTicket(page, base, {
    email: "pat@customer.test",
    name: "Pat Lee",
    subject: "Order arrived damaged",
    message: "The box was crushed in transit.",
    priority: "High",
  });
  await expect(page).toHaveURL(`${base}/tickets/1`);
  await expect(
    page.getByRole("heading", { level: 1, name: "#1 Order arrived damaged" }),
  ).toBeVisible();
  await expect(timeline(page).getByText("The box was crushed in transit.")).toBeVisible();
  await expect(timeline(page).getByText("logged by Avery Agent")).toBeVisible();
  await expect(timeline(page).getByText("Avery Agent created the ticket")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 3. Reply, then add an internal note.
  await formReady(page, "Save reply");
  await field(page, "Reply to the customer").fill("Sorry! A replacement is on its way.");
  await page.getByRole("button", { name: "Save reply" }).click();
  await expect(timeline(page).getByText("Sorry! A replacement is on its way.")).toBeVisible();
  await page.getByText("Internal note", { exact: true }).filter({ visible: true }).click();
  await field(page, "Note for your team").fill("Second damaged order this month.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(timeline(page).getByText("Second damaged order this month.")).toBeVisible();
  await expect(timeline(page).getByText("Internal note · only your team sees this")).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  // 4. Resolve, then reopen; both are in the history.
  await field(page, "Status").selectOption({ label: "Resolved" });
  await expect(
    timeline(page).getByText("Avery Agent changed the status from Open to Resolved"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reopen ticket" }).click();
  await expect(
    timeline(page).getByText("Avery Agent changed the status from Resolved to Open"),
  ).toBeVisible();
  await field(page, "Assignee").selectOption({ label: "Avery Agent" });
  await expect(
    timeline(page).getByText("Avery Agent assigned the ticket to Avery Agent"),
  ).toBeVisible();

  // 5. Tag it; a new name creates the tag.
  await field(page, "Add a tag").fill("VIP");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(timeline(page).getByText("Avery Agent added the tag VIP")).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove tag VIP" })).toBeVisible();

  // 6. Two tabs on the same ticket: the second, older change is refused.
  const other = await context.newPage();
  await other.goto(`${base}/tickets/1`);
  await expect(field(other, "Priority")).toBeEnabled();
  await field(page, "Priority").selectOption({ label: "Urgent" });
  await expect(
    timeline(page).getByText("Avery Agent changed the priority from High to Urgent"),
  ).toBeVisible();
  await field(other, "Priority").selectOption({ label: "Low" });
  await expect(text(other, /Someone else changed this ticket/)).toBeVisible();
  await expect(field(other, "Priority")).toHaveValue("high");
  await other.close();

  // 7. A second ticket from the same customer shows up under "Other tickets".
  await newTicket(page, base, {
    email: "PAT@customer.test",
    name: "Pat Lee",
    subject: "Where is my refund?",
    message: "Still waiting for the refund.",
    priority: "Normal",
  });
  await expect(page).toHaveURL(`${base}/tickets/2`);
  await expect(page.getByRole("link", { name: "#1 Order arrived damaged" })).toBeVisible();

  // 8. The inbox: both tickets, views, search and filters.
  await page.goto(`${base}/inbox`);
  const list = page.getByRole("region", { name: "All tickets" }).filter({ visible: true });
  await expect(list.getByRole("link", { name: /Order arrived damaged/ })).toBeVisible();
  await expect(list.getByRole("link", { name: /Where is my refund/ })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await page.getByRole("link", { name: /Assigned to me/ }).click();
  await expect(page).toHaveURL(`${base}/inbox?view=mine`);
  const mine = page.getByRole("region", { name: "Assigned to me" }).filter({ visible: true });
  await expect(mine.getByRole("link", { name: /Order arrived damaged/ })).toBeVisible();
  await expect(mine.getByRole("link", { name: /Where is my refund/ })).toBeHidden();

  await page.getByRole("link", { name: /All tickets/ }).click();
  await expect(page).toHaveURL(`${base}/inbox`);
  await field(page, "Search tickets").fill("crushed");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(`${base}/inbox?q=crushed`);
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();

  await field(page, "Search tickets").fill("#2");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();
  await expect(page.getByRole("link", { name: /Where is my refund/ })).toBeVisible();

  await page.getByRole("link", { name: "Clear search and filters" }).first().click();
  await expect(page).toHaveURL(`${base}/inbox`);
  await field(page, "Filter by priority").selectOption({ label: "Urgent" });
  await expect(page).toHaveURL(`${base}/inbox?priority=urgent`);
  await expect(text(page, "Showing 1–1 of 1")).toBeVisible();

  await field(page, "Search tickets").fill("nothing-like-this");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(text(page, "No tickets match")).toBeVisible();
});

test("manage categories and attach files to a reply", async ({ page, browser }) => {
  const base = await createWorkspace(page);

  // 1. Categories in Settings: add, refuse a duplicate, rename, remove.
  await page.goto(`${base}/settings`);
  const categories = page.getByRole("list", { name: "Categories" }).filter({ visible: true });
  await expect(text(page, /No categories yet/)).toBeVisible();
  await formReady(page, "Add category");
  await field(page, "New category").fill("Billing");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(categories.getByText("Billing", { exact: true })).toBeVisible();
  await expect(field(page, "New category")).toHaveValue("");

  await field(page, "New category").fill("billing");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(text(page, `There's already a category called "billing".`)).toBeVisible();

  await page.getByRole("button", { name: "Rename Billing" }).click();
  await field(page, "New name for Billing").fill("Payments");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(categories.getByText("Payments", { exact: true })).toBeVisible();
  await expect(categories.getByText("Billing", { exact: true })).toBeHidden();

  await field(page, "New category").fill("Shipping");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(categories.getByText("Shipping", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove Shipping" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(categories.getByText("Shipping", { exact: true })).toBeHidden();
  await expectNoSeriousA11yIssues(page);

  // 2. A new ticket can use the category.
  await page.goto(`${base}/tickets/new`);
  await formReady(page, "Create ticket");
  await field(page, "Email").fill("sam@customer.test");
  await field(page, "Subject").fill("Charged twice");
  await field(page, "What the customer needs").fill("My card was charged twice.");
  await field(page, "Category").selectOption({ label: "Payments" });
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(page).toHaveURL(`${base}/tickets/1`);
  await expect(field(page, "Category")).toHaveValue(/.+/);
  await expect(field(page, "Category").locator("option:checked")).toHaveText("Payments");

  // 3. Attach files: a forbidden type is refused before upload, a PDF goes up.
  await formReady(page, "Save reply");
  const picker = field(page, "Attach files");
  await picker.setInputFiles({
    name: "tool.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("MZ"),
  });
  await expect(text(page, "tool.exe: this kind of file can't be attached.")).toBeVisible();

  const receipt = "%PDF-1.4 receipt for the double charge";
  await picker.setInputFiles({
    name: "bank receipt.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(receipt),
  });
  const toAttach = page.getByRole("list", { name: "Files to attach" }).filter({ visible: true });
  await expect(toAttach.getByText("bank receipt.pdf")).toBeVisible();
  await field(page, "Reply to the customer").fill("Here is the refund receipt.");
  await page.getByRole("button", { name: "Save reply" }).click();

  const download = timeline(page).getByRole("link", { name: /Download bank receipt\.pdf/ });
  await expect(download).toBeVisible();
  await expect(toAttach).toBeHidden();
  await expectNoSeriousA11yIssues(page);

  // 4. The link downloads the same bytes for a member…
  const href = await download.getAttribute("href");
  expect(href).toMatch(new RegExp(`^${base}/attachments/[0-9a-f-]{36}$`));
  const response = await page.request.get(href!);
  expect(response.ok()).toBe(true);
  expect(await response.text()).toBe(receipt);
  expect(response.headers()["content-disposition"]).toContain("bank receipt.pdf");

  // …while a signed-out visitor is sent to log in, and an unknown file is a 404.
  const stranger = await browser.newContext();
  const anonymous = await stranger.request.get(href!, { maxRedirects: 0 });
  expect(anonymous.status()).toBe(307);
  expect(anonymous.headers()["location"]).toContain("/login");
  await stranger.close();
  const missing = await page.request.get(
    `${base}/attachments/00000000-0000-4000-8000-000000000000`,
  );
  expect(missing.status()).toBe(404);
});
