"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { type ActionResult, invalidInput } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

import { GENERIC_AUTH_ERROR, authErrorMessage } from "./errors";
import {
  AFTER_CONFIRM_COOKIE,
  AFTER_LOGIN_PATH,
  CONFIRM_PATH,
  LOGIN_PATH,
  safeNextPath,
} from "./paths";
import { getCurrentUser } from "./queries";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  logInSchema,
  newPasswordSchema,
  signUpSchema,
  updateProfileSchema,
} from "./schemas";

// Every exported function here is a public endpoint: validate all input
// again on the server and never trust what the form already checked.

/** Where email links land. /auth/confirm verifies them and signs the user in. */
function confirmUrl(next?: string) {
  const url = new URL(CONFIRM_PATH, publicEnv.NEXT_PUBLIC_APP_URL);
  if (next) url.searchParams.set("next", next);
  return url.toString();
}

function failure(
  action: string,
  error: { code?: string | undefined; status?: number | undefined; message?: string },
): ActionResult {
  // Log what happened for debugging; show the person a safe message.
  console.error(`[auth] ${action} failed: ${error.code} (${error.status}) ${error.message}`);
  return { ok: false, message: authErrorMessage(error) };
}

/**
 * Supabase limits how often one address can be emailed (about once a minute).
 * That limit only triggers for addresses that have an account, so reporting it
 * would tell a stranger who is registered. Treat it as success and log it.
 */
function isPerAddressEmailLimit(error: { code?: string | undefined }) {
  return error.code === "over_email_send_rate_limit";
}

export async function signUp(input: unknown, next?: unknown): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { fullName, email, password } = parsed.data;
  // Only a path on this site, e.g. an invite link to return to after confirming.
  const nextPath = next === undefined ? undefined : safeNextPath(next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: confirmUrl(nextPath) },
  });
  if (error && !isPerAddressEmailLimit(error)) return failure("signUp", error);
  if (error) console.warn("[auth] signUp email rate-limited", { code: error.code });

  if (nextPath) {
    (await cookies()).set(AFTER_CONFIRM_COOKIE, nextPath, {
      httpOnly: true,
      sameSite: "lax",
      secure: publicEnv.NEXT_PUBLIC_APP_URL.startsWith("https:"),
      path: CONFIRM_PATH,
      maxAge: 60 * 60 * 24,
    });
  }

  // A session means email confirmation is turned off for this project.
  if (data.session) redirect(nextPath ?? AFTER_LOGIN_PATH);

  // Same answer whether or not the email was already registered, so the form
  // can't be used to find out who has an account.
  return { ok: true };
}

export async function logIn(input: unknown, next?: unknown): Promise<ActionResult> {
  const parsed = logInSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return failure("logIn", error);

  redirect(safeNextPath(next));
}

export async function logOut(): Promise<void> {
  const supabase = await createClient();
  // "local" ends this browser's session only, not the user's other devices.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error("[auth] logOut failed", { code: error.code, status: error.status });
  redirect(LOGIN_PATH);
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: confirmUrl("/reset-password"),
  });
  if (error) {
    // Any "no" from Supabase about this address (rate limits included) could
    // reveal whether it has an account, so the visitor always sees the same
    // message. Only outages (5xx, network) are reported as errors.
    if (error.status && error.status < 500) {
      console.warn("[auth] requestPasswordReset refused", {
        code: error.code,
        status: error.status,
      });
      return { ok: true };
    }
    return failure("requestPasswordReset", error);
  }
  return { ok: true };
}

/** Saves the new password and signs out the user's other devices. */
async function saveNewPassword(password: string, action: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return failure(action, error);

  // Anyone else holding an old session (another laptop, a stolen cookie) is out.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
  if (signOutError) {
    console.error(`[auth] ${action}: signing out other sessions failed`, {
      code: signOutError.code,
    });
  }
  return { ok: true };
}

/** Final step of "forgot password": the reset link signed the user in. */
export async function resetPassword(input: unknown): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Your reset link has expired. Request a new one." };

  const result = await saveNewPassword(parsed.data.password, "resetPassword");
  if (!result.ok) return result;
  // Account shows the "password saved" message.
  redirect("/account?password=updated");
}

/**
 * Password change from account settings. Asks for the current password, so
 * someone with access to an open session can't lock the owner out.
 */
export async function changePassword(input: unknown): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Your session has expired. Log in again." };

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError?.code === "invalid_credentials") {
    return {
      ok: false,
      message: "Your current password is incorrect.",
      fieldErrors: { currentPassword: ["Your current password is incorrect."] },
    };
  }
  if (verifyError) return failure("changePassword", verifyError);

  const result = await saveNewPassword(parsed.data.password, "changePassword");
  if (!result.ok) return result;
  return { ok: true, message: "Password updated. Other devices have been signed out." };
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Your session has expired. Log in again." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("id", user.id)
    .select("id")
    .single();

  if (error) {
    console.error("[auth] updateProfile failed", { code: error.code, message: error.message });
    return { ok: false, message: GENERIC_AUTH_ERROR };
  }

  refresh();
  return { ok: true, message: "Name saved." };
}
