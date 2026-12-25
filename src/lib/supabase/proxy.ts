import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { publicEnv } from "@/lib/env";

/**
 * Refreshes the Supabase session for an incoming request and returns the
 * response to send, carrying any updated auth cookies.
 *
 * Called from `src/proxy.ts`. Route protection (redirecting signed-out users)
 * is added in Module 1.3; for now this only keeps sessions fresh.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Make refreshed cookies visible to the page rendering this request…
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          // …and send them back to the browser.
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // No-cache headers so a CDN never serves one user's session to another.
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Must run before the response is returned: this is what triggers the
  // token refresh. Don't put code between creating the client and this call.
  const { data } = await supabase.auth.getClaims();

  return { response, claims: data?.claims ?? null };
}
