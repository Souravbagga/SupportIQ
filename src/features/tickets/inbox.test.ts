import { describe, expect, it } from "vitest";

import {
  escapeLike,
  hasActiveFilters,
  inboxHref,
  parseInboxFilters,
  ticketNumberFromSearch,
} from "./inbox";

const UUID = "3f2b8a4e-9c1d-4e5f-8a7b-6c5d4e3f2a1b";

describe("parseInboxFilters", () => {
  it("defaults to all tickets, page 1, no filters", () => {
    expect(parseInboxFilters({})).toEqual({ view: "all", q: "", page: 1 });
  });

  it("reads every filter from the address", () => {
    expect(
      parseInboxFilters({
        view: "mine",
        q: "  refund ",
        priority: "urgent",
        category: UUID,
        assignee: "none",
        tag: UUID,
        page: "3",
      }),
    ).toEqual({
      view: "mine",
      q: "refund",
      priority: "urgent",
      category: UUID,
      assignee: "none",
      tag: UUID,
      page: 3,
    });
  });

  it("ignores malformed values instead of failing", () => {
    expect(
      parseInboxFilters({
        view: "everything",
        priority: "panic",
        category: "not-an-id",
        assignee: "someone",
        page: "-2",
        q: "x".repeat(500),
      }),
    ).toEqual({ view: "all", q: "", page: 1 });
  });

  it("takes the first value when a parameter repeats", () => {
    expect(parseInboxFilters({ view: ["open", "resolved"] }).view).toBe("open");
  });
});

describe("inboxHref", () => {
  const base = "/w/acme/inbox";
  const filters = parseInboxFilters({ view: "open", priority: "high", page: "2" });

  it("leaves out defaults", () => {
    expect(inboxHref(base, parseInboxFilters({}))).toBe(base);
  });

  it("goes back to page 1 when a filter changes", () => {
    expect(inboxHref(base, filters, { priority: "low" })).toBe(
      "/w/acme/inbox?view=open&priority=low",
    );
  });

  it("keeps filters when only the page changes", () => {
    expect(inboxHref(base, filters, { page: 3 })).toBe(
      "/w/acme/inbox?view=open&priority=high&page=3",
    );
  });

  it("encodes search text", () => {
    expect(inboxHref(base, parseInboxFilters({ q: "a&b c" }))).toBe("/w/acme/inbox?q=a%26b+c");
  });
});

describe("hasActiveFilters", () => {
  it("is false for a plain view and true once anything narrows it", () => {
    expect(hasActiveFilters(parseInboxFilters({ view: "mine" }))).toBe(false);
    expect(hasActiveFilters(parseInboxFilters({ q: "refund" }))).toBe(true);
  });
});

describe("ticketNumberFromSearch", () => {
  it("recognises 42 and #42", () => {
    expect(ticketNumberFromSearch("42")).toBe(42);
    expect(ticketNumberFromSearch(" #42 ")).toBe(42);
  });

  it("ignores other text", () => {
    expect(ticketNumberFromSearch("order 42")).toBeNull();
    expect(ticketNumberFromSearch("#")).toBeNull();
  });
});

describe("escapeLike", () => {
  it("escapes wildcards and backslashes", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
  });
});
