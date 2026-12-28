import { z } from "zod";

/** Same list as the database check on workspaces.slug: these are app routes. */
export const RESERVED_SLUGS = new Set([
  "account",
  "admin",
  "api",
  "app",
  "auth",
  "create",
  "dashboard",
  "dev",
  "help",
  "invite",
  "login",
  "new",
  "onboarding",
  "settings",
  "signup",
  "support",
  "w",
  "www",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters.")
  .max(40, "Use 40 characters or fewer.")
  .regex(/^[a-z0-9](-?[a-z0-9])*$/, "Use lowercase letters, numbers and single dashes.")
  .refine((slug) => !RESERVED_SLUGS.has(slug), "That address is reserved. Try another.");

/** "Acme Store, Inc." → "acme-store-inc". The user can still edit it. */
export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}
