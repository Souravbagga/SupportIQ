import { describe, expect, it } from "vitest";

import { changePasswordSchema, logInSchema, newPasswordSchema, signUpSchema } from "./schemas";

describe("signUpSchema", () => {
  it("accepts valid input and normalizes it", () => {
    const result = signUpSchema.parse({
      fullName: "  Ada Lovelace ",
      email: " Ada@Example.COM ",
      password: "long-enough",
    });
    expect(result).toEqual({
      fullName: "Ada Lovelace",
      email: "ada@example.com",
      password: "long-enough",
    });
  });

  it("explains each problem", () => {
    const result = signUpSchema.safeParse({ fullName: " ", email: "nope", password: "short" });
    expect(result.success).toBe(false);
    const messages = Object.fromEntries(
      (result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]),
    );
    expect(messages).toEqual({
      fullName: "Enter your name.",
      email: "Enter a valid email address.",
      password: "Use at least 8 characters.",
    });
  });

  it("rejects passwords longer than Supabase accepts", () => {
    const result = signUpSchema.safeParse({
      fullName: "Ada",
      email: "ada@example.com",
      password: "x".repeat(73),
    });
    expect(result.success).toBe(false);
  });
});

describe("logInSchema", () => {
  it("doesn't apply new-password rules to existing passwords", () => {
    expect(logInSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(true);
  });

  it("requires a password", () => {
    expect(logInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it("requires both passwords to match", () => {
    const result = newPasswordSchema.safeParse({
      password: "long-enough",
      confirmPassword: "different!",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});

describe("changePasswordSchema", () => {
  it("needs the current password", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "",
      password: "long-enough",
      confirmPassword: "long-enough",
    });
    expect(result.error?.issues[0]?.path).toEqual(["currentPassword"]);
  });

  it("rejects reusing the current password", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "long-enough",
      password: "long-enough",
      confirmPassword: "long-enough",
    });
    expect(result.error?.issues[0]?.message).toMatch(/different from your current/);
  });
});
