import { z } from "zod";

import { TICKET_PRIORITIES, TICKET_STATUSES } from "./constants";

// Shared by the forms (instant feedback) and the Server Actions (the real
// check). Limits match the database's own CHECK constraints.

export const ticketIdSchema = z.uuid();

/** "" from an empty select becomes null. */
const optionalId = z.union([z.literal(""), z.uuid()]).transform((value) => value || null);

const optionalEmail = z
  .string()
  .trim()
  .max(254, "That email address is too long.")
  .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")]))
  .transform((email) => email.toLowerCase() || null);

export const createTicketSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .max(120, "Use at most 120 characters.")
      .transform((name) => name || null),
    customerEmail: optionalEmail,
    subject: z.string().trim().min(1, "Enter a subject.").max(200, "Use at most 200 characters."),
    message: z
      .string()
      .trim()
      .min(1, "Write what the customer needs.")
      .max(10000, "Use at most 10,000 characters."),
    priority: z.enum(TICKET_PRIORITIES, "Choose a priority."),
    categoryId: optionalId,
    assigneeId: optionalId,
    /** An existing customer (from their profile); then name and email are ignored. */
    customerId: optionalId.optional().transform((id) => id ?? null),
  })
  .refine((ticket) => ticket.customerId || ticket.customerName || ticket.customerEmail, {
    path: ["customerEmail"],
    message: "Give the customer's email, name, or both.",
  });

export type CreateTicketValues = z.input<typeof createTicketSchema>;
export type CreateTicketInput = z.output<typeof createTicketSchema>;

/** One change from the ticket's details panel. */
export const ticketChangeSchema = z.discriminatedUnion("field", [
  z.object({ field: z.literal("status"), value: z.enum(TICKET_STATUSES) }),
  z.object({ field: z.literal("priority"), value: z.enum(TICKET_PRIORITIES) }),
  z.object({ field: z.literal("categoryId"), value: optionalId }),
  z.object({ field: z.literal("assigneeId"), value: optionalId }),
]);

export type TicketChange = z.input<typeof ticketChangeSchema>;

export const ticketVersionSchema = z.number().int().positive();

export const messageSchema = z.object({
  type: z.enum(["agent", "internal_note"]),
  body: z
    .string()
    .trim()
    .min(1, "Write a message first.")
    .max(10000, "Use at most 10,000 characters."),
});

export type MessageValues = z.input<typeof messageSchema>;

export const tagNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a tag name.")
  .max(40, "Use at most 40 characters.");

export const tagIdSchema = z.uuid();

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a category name.")
  .max(50, "Use at most 50 characters.");

export const categoryIdSchema = z.uuid();

/** The add / rename category form. */
export const categoryFormSchema = z.object({ name: categoryNameSchema });
export type CategoryFormValues = z.input<typeof categoryFormSchema>;
