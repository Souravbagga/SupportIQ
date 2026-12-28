import { describe, expect, it } from "vitest";

import { needsOnboarding, onboardingPath } from "./onboarding";

describe("onboarding", () => {
  it("is only for the owner of a workspace that isn't set up yet", () => {
    expect(needsOnboarding({ role: "owner", onboardingDone: false })).toBe(true);
    expect(needsOnboarding({ role: "owner", onboardingDone: true })).toBe(false);
    // People who join by invite go straight in.
    expect(needsOnboarding({ role: "admin", onboardingDone: false })).toBe(false);
    expect(needsOnboarding({ role: "agent", onboardingDone: false })).toBe(false);
  });

  it("builds step paths", () => {
    expect(onboardingPath("acme", "team")).toBe("/onboarding/acme/team");
    expect(onboardingPath("acme", "basics")).toBe("/onboarding/acme/basics");
  });
});
