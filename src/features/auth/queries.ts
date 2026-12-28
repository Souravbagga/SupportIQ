import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { loginPathFor } from "./paths";

export type CurrentUser = { id: string; email: string };

/**
 * The signed-in user, or null. Verifies the session token on the server
 * (`getClaims`, never `getSession`). Cached per request, so calling it from
 * several components costs one check.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Checking the token reads the clock (is it expired?). Tell Next this is
  // per-request work so it's never baked into a prerendered page.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims || claims.is_anonymous) return null;
  return { id: claims.sub, email: claims.email ?? "" };
});

/**
 * The signed-in user, or a redirect to log in. Every protected page and
 * action calls this: the proxy's redirect is only a convenience.
 *
 * @param pathname where to come back to after logging in
 */
export async function requireUser(pathname: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPathFor(pathname));
  return user;
}

export type Profile = { fullName: string };

/** The user's own profile row. RLS would hide anyone else's anyway. */
export async function getProfile(user: CurrentUser): Promise<Profile> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    // Details stay in the server log; the error page shows a generic message.
    console.error(`[auth] getProfile failed: ${error.code} ${error.message}`);
    throw new Error("Could not load profile");
  }
  return { fullName: data?.full_name ?? "" };
}
