import { expect } from "@playwright/test";

// Mailpit is the fake inbox in the local Supabase stack (CI only, see D-019).
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type MailpitSearch = { messages: { ID: string; Subject: string }[] };
type MailpitMessage = { HTML: string; Text: string };

/** Waits for an email to `to` whose subject matches, and returns the /auth/confirm link in it. */
export async function getAuthLink(to: string, subject: RegExp): Promise<string> {
  let link = "";
  await expect
    .poll(
      async () => {
        const query = encodeURIComponent(`to:"${to}"`);
        const search = (await (
          await fetch(`${MAILPIT_URL}/api/v1/search?query=${query}`)
        ).json()) as MailpitSearch;
        const message = search.messages.find((m) => subject.test(m.Subject));
        if (!message) return "";
        const full = (await (
          await fetch(`${MAILPIT_URL}/api/v1/message/${message.ID}`)
        ).json()) as MailpitMessage;
        const match = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(full.HTML);
        link = match?.[1]?.replaceAll("&amp;", "&") ?? "";
        return link;
      },
      { message: `email to ${to} matching ${subject}`, timeout: 20_000 },
    )
    .not.toBe("");
  return link;
}
