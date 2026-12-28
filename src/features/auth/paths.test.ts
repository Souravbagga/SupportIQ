import { describe, expect, it } from "vitest";

import {
  isProtectedPath,
  isSignedOutOnlyPath,
  loginPathFor,
  safeNextPath,
  workspaceSlugFromPath,
} from "./paths";

describe("safeNextPath", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/account")).toBe("/account");
    expect(safeNextPath("/w/acme/tickets?status=open")).toBe("/w/acme/tickets?status=open");
  });

  it.each([
    { value: "https://evil.example", why: "absolute URL" },
    { value: "//evil.example", why: "protocol-relative URL" },
    { value: "/\\evil.example", why: "backslash trick" },
    { value: "/ok\\..\\evil", why: "backslash inside" },
    { value: "javascript:alert(1)", why: "javascript URL" },
    { value: "/a\nb", why: "control character" },
    { value: "", why: "empty" },
    { value: undefined, why: "missing" },
    { value: 42, why: "not a string" },
  ])("falls back for $why", ({ value }) => {
    expect(safeNextPath(value)).toBe("/app");
    expect(safeNextPath(value, "/reset-password")).toBe("/reset-password");
  });
});

describe("route groups", () => {
  it("knows which routes need a session", () => {
    expect(isProtectedPath("/account")).toBe(true);
    expect(isProtectedPath("/app")).toBe(true);
    expect(isProtectedPath("/w/acme")).toBe(true);
    expect(isProtectedPath("/onboarding")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    // Invite links work signed out: the page offers log in / sign up.
    expect(isProtectedPath("/invite/abc")).toBe(false);
    // Prefix match is per path segment, not per character.
    expect(isProtectedPath("/accounting")).toBe(false);
    expect(isProtectedPath("/welcome")).toBe(false);
  });

  it("knows which pages are for signed-out visitors only", () => {
    expect(isSignedOutOnlyPath("/login")).toBe(true);
    expect(isSignedOutOnlyPath("/signup")).toBe(true);
    expect(isSignedOutOnlyPath("/reset-password")).toBe(false);
  });
});

describe("loginPathFor", () => {
  it("remembers where the visitor was going", () => {
    expect(loginPathFor("/w/acme/tickets", "?status=open")).toBe(
      "/login?next=%2Fw%2Facme%2Ftickets%3Fstatus%3Dopen",
    );
  });

  it("skips next for the default destination", () => {
    expect(loginPathFor("/app")).toBe("/login");
  });
});

describe("workspaceSlugFromPath", () => {
  it("reads the workspace address from workspace pages", () => {
    expect(workspaceSlugFromPath("/w/acme")).toBe("acme");
    expect(workspaceSlugFromPath("/w/acme-store/settings/members")).toBe("acme-store");
  });

  it("ignores everything else", () => {
    expect(workspaceSlugFromPath("/w")).toBeNull();
    expect(workspaceSlugFromPath("/w/")).toBeNull();
    expect(workspaceSlugFromPath("/w/ab")).toBeNull();
    expect(workspaceSlugFromPath("/w/Acme")).toBeNull();
    expect(workspaceSlugFromPath("/account")).toBeNull();
    expect(workspaceSlugFromPath("/x/w/acme")).toBeNull();
  });
});
