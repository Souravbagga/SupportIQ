import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { AFTER_LOGIN_PATH, LOGIN_PATH, safeNextPath } from "@/features/auth/paths";
import { createClient } from "@/lib/supabase/server";

// Only the link types this app sends. Add "invite" or "email_change" when
// those features exist; fewer accepted types means less to misuse.
const OTP_TYPES: readonly EmailOtpType[] = ["signup", "email", "recovery"];

/**
 * Where confirmation and password-reset emails link to. Verifies the link,
 * which signs the user in, then sends them on.
 *
 * Accepts both link styles Supabase can send:
 * - `?token_hash=…&type=…` from our email templates (works in any browser)
 * - `?code=…` from Supabase's default templates (same browser only)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const code = params.get("code");
  const type = OTP_TYPES.find((otpType) => otpType === params.get("type"));

  const fallback = type === "recovery" ? "/reset-password" : AFTER_LOGIN_PATH;
  const next = safeNextPath(params.get("next"), fallback);

  const supabase = await createClient();
  let error: { code?: string | undefined; message: string } | null = {
    message: "No token in link",
  };

  if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash }));
  } else if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  }

  if (error) {
    console.error("[auth] confirm link failed", { code: error.code, message: error.message });
    redirect(`${LOGIN_PATH}?error=link_invalid`);
  }

  redirect(next);
}
