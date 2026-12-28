import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { RESERVED_SLUGS, slugify, slugSchema } from "./slug";

describe("slugify", () => {
  it.each([
    ["Acme Store", "acme-store"],
    ["  Acme   Store, Inc.  ", "acme-store-inc"],
    ["Café Zoë", "cafe-zoe"],
    ["---", ""],
    ["a".repeat(60), "a".repeat(40)],
    [`${"a".repeat(39)} b`, "a".repeat(39)],
  ])("%j → %j", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });
});

describe("slugSchema", () => {
  it.each(["acme", "acme-store", "a1b", "123"])("accepts %j", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it("lowercases and trims", () => {
    expect(slugSchema.parse("  Acme ")).toBe("acme");
  });

  it.each(["ab", "-acme", "acme-", "ac--me", "ac me", "acmé", "a".repeat(41), "login", "w"])(
    "rejects %j",
    (slug) => {
      expect(slugSchema.safeParse(slug).success).toBe(false);
    },
  );

  it("reserves the same words as the database", () => {
    const migration = readFileSync(
      join(process.cwd(), "supabase/migrations/20261228120000_workspaces.sql"),
      "utf8",
    );
    for (const slug of RESERVED_SLUGS) expect(migration).toContain(`'${slug}'`);
  });
});
