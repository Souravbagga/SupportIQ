/**
 * Turns Supabase Auth errors into messages people can act on.
 * Unknown errors get a generic message; details go to the server log only.
 */

type AuthErrorLike = { code?: string | undefined; status?: number | undefined; message?: string };

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email or password is incorrect.",
  email_not_confirmed: "Confirm your email first. Check your inbox for the link we sent.",
  over_email_send_rate_limit: "Too many emails sent. Wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Wait a few minutes and try again.",
  same_password: "Choose a password you haven't used here before.",
  weak_password: "That password is too easy to guess. Try a longer one.",
  email_address_invalid: "Enter a valid email address.",
  signup_disabled: "Sign-ups are closed right now.",
  session_not_found: "Your session has expired. Log in again.",
};

export const GENERIC_AUTH_ERROR = "Something went wrong. Try again in a moment.";
export const SERVICE_UNAVAILABLE = "We couldn't reach the login service. Try again in a moment.";

export function authErrorMessage(error: AuthErrorLike): string {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]!;
  // Network failures (the auth server is down or unreachable) have no HTTP status.
  if (!error.status) return SERVICE_UNAVAILABLE;
  return GENERIC_AUTH_ERROR;
}
