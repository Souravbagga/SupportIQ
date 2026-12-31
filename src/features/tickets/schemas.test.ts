import { describe, expect, it } from "vitest";

import { categoryNameSchema, createTicketSchema, type CreateTicketValues } from "./schemas";

const valid: CreateTicketValues = {
  customerName: "  Pat Lee ",
  customerEmail: " Pat@Example.com ",
  subject: " Order arrived damaged ",
  message: "The box was crushed.",
  priority: "high",
  categoryId: "",
  assigneeId: "",
};

describe("createTicketSchema", () => {
  it("trims, lowercases the email and turns empty choices into null", () => {
    expect(createTicketSchema.parse(valid)).toEqual({
      customerName: "Pat Lee",
      customerEmail: "pat@example.com",
      subject: "Order arrived damaged",
      message: "The box was crushed.",
      priority: "high",
      categoryId: null,
      assigneeId: null,
      customerId: null,
    });
  });

  it("is enough to name an existing customer, from their profile", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const forCustomer = { ...valid, customerName: "", customerEmail: "", customerId: id };
    expect(createTicketSchema.parse(forCustomer).customerId).toBe(id);
    expect(createTicketSchema.safeParse({ ...forCustomer, customerId: "" }).success).toBe(false);
    expect(createTicketSchema.safeParse({ ...forCustomer, customerId: "nope" }).success).toBe(
      false,
    );
  });

  it("accepts the raw values of an untouched form (empty optional fields)", () => {
    const untouched = { ...valid, customerName: "", categoryId: "", assigneeId: "" };
    expect(createTicketSchema.safeParse(untouched).success).toBe(true);
  });

  it("accepts a customer with only a name, or only an email", () => {
    expect(createTicketSchema.safeParse({ ...valid, customerEmail: "" }).success).toBe(true);
    expect(createTicketSchema.safeParse({ ...valid, customerName: "" }).success).toBe(true);
  });

  it("needs a name or an email", () => {
    const result = createTicketSchema.safeParse({ ...valid, customerName: " ", customerEmail: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["customerEmail"]);
  });

  it("rejects a malformed email, empty subject or message, and unknown priority", () => {
    const fields = (values: Partial<CreateTicketValues>) =>
      createTicketSchema.safeParse({ ...valid, ...values }).error?.issues.map((i) => i.path[0]);
    expect(fields({ customerEmail: "not-an-email" })).toEqual(["customerEmail"]);
    expect(fields({ subject: "   " })).toEqual(["subject"]);
    expect(fields({ message: "" })).toEqual(["message"]);
    expect(fields({ priority: "panic" as "high" })).toEqual(["priority"]);
    expect(fields({ assigneeId: "someone" })).toEqual(["assigneeId"]);
  });

  it("matches the database limits", () => {
    expect(createTicketSchema.safeParse({ ...valid, subject: "x".repeat(201) }).success).toBe(
      false,
    );
    expect(createTicketSchema.safeParse({ ...valid, message: "x".repeat(10001) }).success).toBe(
      false,
    );
  });
});

describe("categoryNameSchema", () => {
  it("trims the name and keeps it between 1 and 50 characters", () => {
    expect(categoryNameSchema.parse("  Billing ")).toBe("Billing");
    expect(categoryNameSchema.safeParse("   ").success).toBe(false);
    expect(categoryNameSchema.safeParse("x".repeat(50)).success).toBe(true);
    expect(categoryNameSchema.safeParse("x".repeat(51)).success).toBe(false);
  });
});
