import { describe, expect, it } from "vitest";

import { customerSchema, type CustomerValues } from "./schemas";

const valid: CustomerValues = {
  name: "  Pat Lee ",
  email: " Pat@Example.com ",
  phone: " +1 (555) 010-2000 ",
  notes: "",
};

describe("customerSchema", () => {
  it("trims, lower-cases the email and turns empty fields into null", () => {
    expect(customerSchema.parse(valid)).toEqual({
      name: "Pat Lee",
      email: "pat@example.com",
      phone: "+1 (555) 010-2000",
      notes: null,
    });
  });

  it("accepts the raw values of an untouched form with only a name", () => {
    expect(customerSchema.safeParse({ ...valid, email: "", phone: "" }).success).toBe(true);
  });

  it("needs a name or an email", () => {
    const result = customerSchema.safeParse({ name: " ", email: "", phone: "", notes: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["email"]);
  });

  it("rejects bad emails, phones and over-long fields", () => {
    expect(customerSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, phone: "call me" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, name: "x".repeat(121) }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, notes: "x".repeat(5001) }).success).toBe(false);
  });
});
