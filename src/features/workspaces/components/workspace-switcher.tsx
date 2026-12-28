"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";

import { useSidebar } from "@/components/layout/sidebar-context";
import { WorkspaceBadge } from "@/components/layout/workspace-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { ROLE_LABELS, type WorkspaceRole } from "../roles";

type WorkspaceSwitcherProps = {
  current: { name: string; slug: string };
  workspaces: { name: string; slug: string; role: WorkspaceRole }[];
};

/** Top of the sidebar: the current workspace, and a menu to switch or create one. */
export function WorkspaceSwitcher({ current, workspaces }: WorkspaceSwitcherProps) {
  const { collapsed } = useSidebar();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-md p-1 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        )}
        aria-label={`Workspace: ${current.name}. Switch workspace`}
      >
        <WorkspaceBadge name={current.name} className="flex-1" />
        {!collapsed ? (
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Workspaces
        </DropdownMenuLabel>
        {workspaces.map((workspace) => (
          <DropdownMenuItem key={workspace.slug} asChild>
            <Link href={`/w/${workspace.slug}`}>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{workspace.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {ROLE_LABELS[workspace.role]}
                </span>
              </span>
              {workspace.slug === current.slug ? <Check aria-label="Current workspace" /> : null}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/onboarding">
            <Plus aria-hidden="true" />
            Create workspace
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
