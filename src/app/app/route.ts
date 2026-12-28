import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { LAST_WORKSPACE_COOKIE, LOGIN_PATH } from "@/features/auth/paths";
import { getCurrentUser } from "@/features/auth/queries";
import { needsOnboarding, onboardingPath } from "@/features/workspaces/onboarding";
import { getMyWorkspaces } from "@/features/workspaces/queries";

/**
 * The signed-in home: opens the last workspace used (if the user is still a
 * member), else their first one, else onboarding to create one. An owner who
 * hasn't finished setting up their workspace goes back to that step.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return redirectTo(request, LOGIN_PATH);

  const workspaces = await getMyWorkspaces(user);
  const lastUsed = (await cookies()).get(LAST_WORKSPACE_COOKIE)?.value;
  const target = workspaces.find((workspace) => workspace.slug === lastUsed) ?? workspaces[0];
  if (!target) return redirectTo(request, "/onboarding");
  if (needsOnboarding(target)) return redirectTo(request, onboardingPath(target.slug, "team"));
  return redirectTo(request, `/w/${target.slug}`);
}

function redirectTo(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("cache-control", "private, no-store");
  return response;
}
