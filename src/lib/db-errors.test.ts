import { describe, expect, it } from "vitest";

import { GENERIC_DB_ERROR, dbErrorMessage } from "./db-errors";

describe("dbErrorMessage", () => {
  it("shows messages our SQL functions raise on purpose", () => {
    expect(dbErrorMessage({ code: "P0001", message: "This invitation has expired." })).toBe(
      "This invitation has expired.",
    );
  });

  it("never shows other database messages", () => {
    const message = dbErrorMessage({ code: "XX000", message: "relation secret_table blew up" });
    expect(message).toBe(GENERIC_DB_ERROR);
    expect(dbErrorMessage({ code: "42501", message: "permission denied for table x" })).toBe(
      "You don't have permission to do that.",
    );
  });
});
