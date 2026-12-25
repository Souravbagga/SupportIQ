import { parsePublicEnv } from "./env.schema";

/**
 * Validated public environment variables (safe to expose to the browser).
 * The app fails fast at startup if any are missing or malformed.
 *
 * Next.js only inlines `NEXT_PUBLIC_*` values into client bundles when they are
 * referenced literally (`process.env.NEXT_PUBLIC_X`), so each one is listed
 * explicitly instead of passing `process.env` as a whole.
 *
 * Server-only secrets live in `env.server.ts`.
 */
export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
});
