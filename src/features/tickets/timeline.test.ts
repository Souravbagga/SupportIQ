import { describe, expect, it } from "vitest";

import { describeEvent, personName, type TimelineNames } from "./timeline";

const names: TimelineNames = {
  people: new Map([["u1", "Dana"]]),
  categories: new Map([["c1", "Billing"]]),
  tags: new Map([["t1", "VIP"]]),
};

const describe_ = (event: string, fromValue: string | null, toValue: string | null) =>
  describeEvent({ event, fromValue, toValue }, names);

describe("describeEvent", () => {
  it("describes status and priority changes with their labels", () => {
    expect(describe_("status", "open", "pending_customer")).toBe(
      "changed the status from Open to Pending customer",
    );
    expect(describe_("priority", "normal", "urgent")).toBe(
      "changed the priority from Normal to Urgent",
    );
  });

  it("names assignees, categories and tags, and says when they were deleted", () => {
    expect(describe_("assignee", null, "u1")).toBe("assigned the ticket to Dana");
    expect(describe_("assignee", "u1", null)).toBe("unassigned the ticket");
    expect(describe_("assignee", null, "gone")).toBe("assigned the ticket to A former teammate");
    expect(describe_("category", null, "c1")).toBe("set the category to Billing");
    expect(describe_("category", "c1", null)).toBe("removed the category");
    expect(describe_("category", null, "gone")).toBe("set the category to a deleted category");
    expect(describe_("tag_added", null, "t1")).toBe("added the tag VIP");
    expect(describe_("tag_removed", "gone", null)).toBe("removed the tag (deleted tag)");
  });

  it("covers creation, renames and unknown kinds", () => {
    expect(describe_("created", null, "open")).toBe("created the ticket");
    expect(describe_("subject", "Old", "New")).toBe("renamed the ticket to “New”");
    expect(describe_("something_new", null, null)).toBe("changed the ticket");
  });
});

describe("personName", () => {
  it("falls back for unknown or missing people", () => {
    expect(personName(names, "u1")).toBe("Dana");
    expect(personName(names, "gone")).toBe("A former teammate");
    expect(personName(names, null)).toBe("Someone");
  });
});
