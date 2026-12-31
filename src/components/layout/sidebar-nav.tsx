"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { navIcons } from "./nav-icons";
import type { NavItem, NavSection } from "./nav-types";
import { useSidebar } from "./sidebar-context";

type SidebarNavProps = {
  sections: NavSection[];
  /** Called after a link is clicked (the mobile drawer uses it to close itself). */
  onNavigate?: () => void;
};

export function isNavItemActive(item: NavItem, pathname: string) {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.alsoActiveOn ?? [])].some(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
}

export function SidebarNav({ sections, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();

  return (
    <div className="flex flex-col gap-5">
      {sections.map((section, sectionIndex) => (
        <div key={section.label ?? sectionIndex} className="flex flex-col gap-0.5">
          {section.label && !collapsed ? (
            <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {section.label}
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.label}>
                <NavLink
                  item={item}
                  active={isNavItemActive(item, pathname)}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

type NavLinkProps = {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
};

function NavLink({ item, active, collapsed, onNavigate }: NavLinkProps) {
  const Icon = navIcons[item.icon];
  const base =
    "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";

  const content = (
    <>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className={cn("flex-1 truncate", collapsed && "sr-only")}>{item.label}</span>
      {item.comingSoon && !collapsed ? (
        <span className="rounded-sm bg-muted px-1.5 py-px text-[10px] font-medium text-muted-foreground">
          Soon
        </span>
      ) : null}
    </>
  );

  const element = item.comingSoon ? (
    <span
      aria-disabled="true"
      className={cn(
        base,
        "cursor-not-allowed text-muted-foreground/70",
        collapsed && "justify-center",
      )}
    >
      {content}
      <span className="sr-only">(coming soon)</span>
    </span>
  ) : (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        base,
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
        collapsed && "justify-center",
      )}
    >
      {content}
    </Link>
  );

  if (!collapsed) return element;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{element}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
        {item.comingSoon ? " (coming soon)" : ""}
      </TooltipContent>
    </Tooltip>
  );
}
