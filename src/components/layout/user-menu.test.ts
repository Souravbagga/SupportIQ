import { describe, expect, it } from "vitest";

import { getInitials } from "./user-menu";

describe("getInitials", () => {
  it.each([
    ["Jordan Lee", "JL"],
    ["maya", "M"],
    ["Ana Maria Souza", "AS"],
    ["  extra   spaces  ", "ES"],
    ["", "?"],
  ])("%j → %s", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});
