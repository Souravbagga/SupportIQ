import { describe, expect, it } from "vitest";

import { GENERIC_AUTH_ERROR, SERVICE_UNAVAILABLE, authErrorMessage } from "./errors";

describe("authErrorMessage", () => {
  it("translates known Supabase error codes", () => {
    expect(authErrorMessage({ code: "invalid_credentials", status: 400 })).toBe(
      "Email or password is incorrect.",
    );
    expect(authErrorMessage({ code: "over_email_send_rate_limit", status: 429 })).toMatch(
      /too many emails/i,
    );
  });

  it("reports an unreachable auth server", () => {
    expect(authErrorMessage({ message: "fetch failed" })).toBe(SERVICE_UNAVAILABLE);
  });

  it("never shows raw server messages", () => {
    expect(
      authErrorMessage({ code: "unexpected_failure", status: 500, message: "db exploded" }),
    ).toBe(GENERIC_AUTH_ERROR);
  });
});
