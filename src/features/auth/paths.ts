/**
 * Where auth sends people, and which routes need a session.
 * Plain functions (no server imports) so the proxy and tests can use them.
 */

/**
 * Signed-in home. /app picks the workspace to open (last used, else the
 * first) or sends people without one to create it.
 */
export const AFTER_LOGIN_PATH = "/app";
export const LOGIN_PATH = "/login";

/** Routes that need a signed-in user. Server code checks again (requireUser). */
const PROTECTED_PREFIXES = ["/account", "/app", "/onboarding", "/w"];

/** Pages only for signed-out visitors; signed-in users are sent on. */
const SIGNED_OUT_ONLY = ["/login", "/signup"];

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isSignedOutOnlyPath(pathname: string) {
  return SIGNED_OUT_ONLY.some((prefix) => matchesPrefix(pathname, prefix));
}

/**
 * Returns `next` only if it's a path on this site, so a crafted link like
 * `/login?next=https://evil.example` can't send people elsewhere after login.
 */
export function safeNextPath(next: unknown, fallback: string = AFTER_LOGIN_PATH): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 2048) return fallback;
  // Must be a single leading slash: "//host" and "/\host" are other sites.
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  // Reject control characters and backslashes, which browsers may normalize.
  if (/[\u0000-\u001f\\]/.test(next)) return fallback;
  return next;
}

/** `/login?next=…` for a page the visitor tried to open while signed out. */
export function loginPathFor(pathname: string, search = "") {
  const next = `${pathname}${search}`;
  if (next === "/" || next === AFTER_LOGIN_PATH) return LOGIN_PATH;
  return `${LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}

/**
 * Cookie holding where to go after confirming a new account's email (e.g. back
 * to an invite). Our email templates link to /auth/confirm without it, so the
 * sign-up action leaves it here. Scoped to that one route; re-checked there.
 */
export const AFTER_CONFIRM_COOKIE = "siq_next";
export const CONFIRM_PATH = "/auth/confirm";

/** Cookie remembering the last workspace opened, so /app can return to it. Only a hint: membership is checked every time. */
export const LAST_WORKSPACE_COOKIE = "siq_ws";

/** The workspace address in a /w/<slug>/… path, or null. */
export function workspaceSlugFromPath(pathname: string): string | null {
  const match = /^\/w\/([a-z0-9-]{3,40})(?:\/|$)/.exec(pathname);
  return match?.[1] ?? null;
}
