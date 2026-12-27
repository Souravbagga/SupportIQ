import { type Page, expect } from "@playwright/test";

/**
 * Waits until a form's JavaScript is ready (its submit button turns enabled).
 * Typing before that can be wiped when the form starts up.
 */
export async function formReady(page: Page, submitLabel: string) {
  await expect(
    page.getByRole("button", { name: submitLabel, exact: true }).filter({ visible: true }),
  ).toBeEnabled();
}
