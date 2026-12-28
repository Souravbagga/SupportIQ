import { type NextRequest, NextResponse } from "next/server";

import {
  AFTER_LOGIN_PATH,
  isProtectedPath,
  isSignedOutOnlyPath,
  LAST_WORKSPACE_COOKIE,
  loginPathFor,
  workspaceSlugFromPath,
} from "@/features/auth/paths";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every matched request (Next 16's replacement for middleware):
 * 1. keeps the Supabase session fresh;
 * 2. sends signed-out visitors from private pages to log in, and signed-in
 *    users away from log in / sign up;
 * 3. remembers the last workspace opened, for /app.
 *
 * This is a convenience, not the security boundary: every private page and
 * Server Action checks the user again on the server (requireUser), and the
 * database enforces Row Level Security.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname, search } = request.nextUrl;
  const signedIn = Boolean(claims) && !claims?.is_anonymous;

  if (!signedIn && isProtectedPath(pathname)) {
    return redirectKeepingCookies(request, response, loginPathFor(pathname, search));
  }
  if (signedIn && isSignedOutOnlyPath(pathname) && request.method === "GET") {
    return redirectKeepingCookies(request, response, AFTER_LOGIN_PATH);
  }

  const slug = signedIn && request.method === "GET" ? workspaceSlugFromPath(pathname) : null;
  if (slug && request.cookies.get(LAST_WORKSPACE_COOKIE)?.value !== slug) {
    response.cookies.set(LAST_WORKSPACE_COOKIE, slug, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

/** A redirect that still carries any refreshed session cookies and no-cache headers. */
function redirectKeepingCookies(request: NextRequest, from: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}

export const config = {
  matcher: [
    // Everything except Next internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
