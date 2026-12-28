import { describe, expect, it } from "vitest";

import { inviteSchema, updateWorkspaceSchema } from "./schemas";

const valid = {
  name: "Acme",
  slug: "acme",
  timezone: "Europe/London",
  brandColor: "#4F46E5",
  websiteUrl: "",
};

describe("updateWorkspaceSchema", () => {
  it("accepts valid settings and normalises the colour", () => {
    expect(updateWorkspaceSchema.parse(valid).brandColor).toBe("#4f46e5");
  });

  it.each([
    { field: "timezone", value: "Mars/Olympus" },
    { field: "brandColor", value: "red" },
    { field: "websiteUrl", value: "javascript:alert(1)" },
    { field: "websiteUrl", value: "acme.com" },
    { field: "name", value: " a " },
  ])("rejects $field = $value", ({ field, value }) => {
    const result = updateWorkspaceSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });

  it("accepts a website address", () => {
    expect(
      updateWorkspaceSchema.safeParse({ ...valid, websiteUrl: "https://acme.com" }).success,
    ).toBe(true);
  });
});

describe("inviteSchema", () => {
  it("never allows inviting someone as owner", () => {
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
    expect(inviteSchema.parse({ email: " A@B.CO ", role: "agent" })).toEqual({
      email: "a@b.co",
      role: "agent",
    });
  });
});
