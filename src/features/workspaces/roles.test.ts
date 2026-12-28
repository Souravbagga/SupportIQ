import { describe, expect, it } from "vitest";

import { canManageMember, canManageWorkspace, canTransferOwnership } from "./roles";

describe("workspace roles", () => {
  it("lets owners and admins manage the workspace", () => {
    expect(canManageWorkspace("owner")).toBe(true);
    expect(canManageWorkspace("admin")).toBe(true);
    expect(canManageWorkspace("agent")).toBe(false);
  });

  it("never offers to manage an owner (ownership moves only by transfer)", () => {
    expect(canManageMember("owner", "owner")).toBe(false);
    expect(canManageMember("admin", "owner")).toBe(false);
  });

  it("lets owners and admins manage admins and agents, but not agents", () => {
    expect(canManageMember("owner", "admin")).toBe(true);
    expect(canManageMember("owner", "agent")).toBe(true);
    expect(canManageMember("admin", "admin")).toBe(true);
    expect(canManageMember("admin", "agent")).toBe(true);
    expect(canManageMember("agent", "agent")).toBe(false);
    expect(canManageMember("agent", "admin")).toBe(false);
  });

  it("lets only the owner transfer ownership", () => {
    expect(canTransferOwnership("owner")).toBe(true);
    expect(canTransferOwnership("admin")).toBe(false);
    expect(canTransferOwnership("agent")).toBe(false);
  });
});
