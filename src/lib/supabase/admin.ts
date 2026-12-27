import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

/**
 * Supabase client with the SECRET key. It BYPASSES Row Level Security.
 *
 * Rules (D-013):
 * - Import only from explicitly approved server modules (widget endpoints,
 *   background jobs, invitation lookup).
 * - Every query must filter by `workspace_id` itself, because RLS won't.
 * - Never use it just because a user-scoped query was inconvenient.
 */
export function createAdminClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
