import { z } from "zod";

/**
 * Validation rules for public environment variables. Pure functions with no
 * side effects, so they can be unit-tested without real env vars.
 * The validated values themselves are exported from `env.ts`.
 */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.url(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(raw);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(
      `Invalid or missing public environment variables: ${missing}. See docs/ENVIRONMENT.md.`,
    );
  }
  return result.data;
}
