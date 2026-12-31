import { z } from "zod";

// Shared by the customer forms and the Server Actions. Limits match the
// database's CHECK constraints on public.customers.

export const customerIdSchema = z.uuid();

/** Empty text becomes null, so a cleared field clears the stored value. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null);

export const customerSchema = z
  .object({
    name: optionalText(120, "Use at most 120 characters."),
    email: z
      .string()
      .trim()
      .max(254, "That email address is too long.")
      .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")]))
      .transform((email) => email.toLowerCase() || null),
    phone: z
      .string()
      .trim()
      .max(40, "Use at most 40 characters.")
      .regex(/^[0-9+()\-.\s]*$/, "Use digits, spaces and + ( ) - . only.")
      .transform((phone) => phone || null),
    notes: optionalText(5000, "Use at most 5,000 characters."),
  })
  .refine((customer) => customer.name || customer.email, {
    path: ["email"],
    message: "Give the customer's email, name, or both.",
  });

export type CustomerValues = z.input<typeof customerSchema>;
export type CustomerInput = z.output<typeof customerSchema>;
