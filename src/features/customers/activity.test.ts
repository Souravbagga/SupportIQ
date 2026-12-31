import { describe, expect, it } from "vitest";

import type { TimelineNames } from "@/features/tickets/timeline";

import { describeActivity } from "./activity";

const AVERY = "11111111-1111-4111-8111-111111111111";
const names: TimelineNames = {
  people: new Map([[AVERY, "Avery Agent"]]),
  categories: new Map(),
  tags: new Map(),
};

describe("describeActivity", () => {
  it("says who did what to a ticket", () => {
    const created = {
      kind: "event" as const,
      event: "created",
      fromValue: null,
      toValue: "open",
      actorId: AVERY,
    };
    expect(describeActivity(created, names, "Pat")).toBe("Avery Agent created the ticket");
    const resolved = { ...created, event: "status", fromValue: "open", toValue: "resolved" };
    expect(describeActivity(resolved, names, "Pat")).toBe(
      "Avery Agent changed the status from Open to Resolved",
    );
  });

  it("names who wrote each message", () => {
    const message = (
      type: "customer" | "agent" | "internal_note" | "ai",
      authorId: string | null,
    ) => ({
      kind: "message" as const,
      type,
      authorId,
    });
    expect(describeActivity(message("customer", AVERY), names, "Pat Lee")).toBe("Pat Lee wrote");
    expect(describeActivity(message("agent", AVERY), names, "Pat")).toBe("Avery Agent replied");
    expect(describeActivity(message("internal_note", AVERY), names, "Pat")).toBe(
      "Avery Agent added an internal note",
    );
    expect(describeActivity(message("agent", "gone"), names, "Pat")).toBe(
      "A former teammate replied",
    );
    expect(describeActivity(message("ai", null), names, "Pat")).toBe("The AI assistant replied");
  });
});
