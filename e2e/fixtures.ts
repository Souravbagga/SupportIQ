import { test as base, expect } from "@playwright/test";

// Every test fails if a page throws or logs an error in the browser, even when
// the screen still looks right: crashes caught by an error page (error.tsx logs
// them) or by React would otherwise pass unnoticed.

// Browser noise that isn't an app error: a 404 status for a page we expect to
// be missing, or an aborted request when a test navigates away.
const IGNORED = [/Failed to load resource/, /net::ERR_ABORTED/];

export const test = base.extend<{ browserErrors: void }>({
  browserErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      const watch = (page: import("@playwright/test").Page) => {
        page.on("pageerror", (error) => errors.push(`Uncaught: ${error.message}`));
        page.on("console", (message) => {
          if (message.type() !== "error") return;
          const text = message.text();
          if (!IGNORED.some((pattern) => pattern.test(text))) errors.push(`Console: ${text}`);
        });
      };
      context.pages().forEach(watch);
      context.on("page", watch);
      await use();
      expect(errors, "errors in the browser during this test").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
export type { Page } from "@playwright/test";
