"use client";

import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { UserMenu } from "@/components/layout/user-menu";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { logOut } from "@/features/auth/actions";

/** Bottom of the sidebar: the signed-in user, with account settings and log out. */
export function WorkspaceUserMenu({ name, email }: { name: string; email: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <UserMenu name={name || email} email={email}>
      <DropdownMenuItem asChild>
        <Link href="/account">
          <UserRound aria-hidden="true" />
          Account settings
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem disabled={pending} onSelect={() => startTransition(async () => logOut())}>
        <LogOut aria-hidden="true" />
        {pending ? "Logging out…" : "Log out"}
      </DropdownMenuItem>
    </UserMenu>
  );
}
