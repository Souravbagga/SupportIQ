import { z } from "zod";

import { emailSchema } from "@/features/auth/schemas";

import { businessHoursFormSchema } from "./business-hours";
import { ASSIGNABLE_ROLES } from "./roles";
import { slugSchema } from "./slug";
import { isValidTimeZone } from "./timezones";

const nameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(80, "Use 80 characters or fewer.");

const timezoneSchema = z
  .string()
  .min(1, "Choose a time zone.")
  .max(64)
  .refine(isValidTimeZone, "Choose a time zone from the list.");

export const workspaceIdSchema = z.uuid();
export const userIdSchema = z.uuid();

export const createWorkspaceSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  timezone: timezoneSchema,
});

const brandColorSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^#[0-9a-f]{6}$/, "Use a hex colour like #4f46e5.");

const websiteUrlSchema = z
  .string()
  .trim()
  .max(2048, "That address is too long.")
  .refine(
    (url) => url === "" || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(url),
    "Use a full address starting with https://",
  );

export const updateWorkspaceSchema = z.object({
  name: nameSchema,
  slug: slugSchema,
  timezone: timezoneSchema,
  brandColor: brandColorSchema,
  websiteUrl: websiteUrlSchema,
});

/** The last onboarding step: when the team answers and how the brand looks. */
export const supportBasicsSchema = z.object({
  businessHours: businessHoursFormSchema,
  brandColor: brandColorSchema,
  websiteUrl: websiteUrlSchema,
});

export const businessHoursSchema = z.object({ businessHours: businessHoursFormSchema });

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(ASSIGNABLE_ROLES),
});

export const changeRoleSchema = z.object({
  userId: userIdSchema,
  role: z.enum(ASSIGNABLE_ROLES),
});

export type CreateWorkspaceInput = z.input<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.input<typeof updateWorkspaceSchema>;
export type InviteInput = z.input<typeof inviteSchema>;
export type SupportBasicsInput = z.input<typeof supportBasicsSchema>;
export type BusinessHoursInput = z.input<typeof businessHoursSchema>;
