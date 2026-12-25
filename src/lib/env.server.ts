import "server-only";

import { z } from "zod";

/**
 * Server-only environment variables. Importing this file from client code fails
 * the build (`server-only`), so secrets can never reach the browser.
 */
const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
});

const result = serverEnvSchema.safeParse({
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
});

if (!result.success) {
  const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
  throw new Error(
    `Invalid or missing server environment variables: ${missing}. See docs/ENVIRONMENT.md.`,
  );
}

export const serverEnv = result.data;
