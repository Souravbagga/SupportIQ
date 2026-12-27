"use client";

import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import type { NavSection } from "./nav-types";
import { SidebarContext } from "./sidebar-context";
import { SidebarNav } from "./sidebar-nav";

type AppShellProps = {
  /** Top of the sidebar: the workspace name now, the workspace switcher from Module 1.4. */
  header: ReactNode;
  sections: NavSection[];
  /** Bottom of the sidebar, usually the user menu. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * The layout of every signed-in page: sidebar on desktop (collapsible to icons),
 * slide-out drawer on mobile, page content on the right.
 */
export function AppShell({ header, sections, footer, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <SidebarContext value={{ collapsed }}>
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:flex",
            collapsed ? "w-16" : "w-60",
          )}
        >
          <div
            className={cn(
              "flex h-14 items-center gap-2 px-3",
              collapsed ? "justify-center" : "justify-between",
            )}
          >
            {!collapsed ? <div className="min-w-0 flex-1">{header}</div> : null}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className="text-muted-foreground"
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
            <SidebarNav sections={sections} />
          </nav>
          {footer ? <div className="border-t border-sidebar-border p-3">{footer}</div> : null}
        </aside>
      </SidebarContext>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SidebarContext value={{ collapsed: false }}>
                <div className="flex h-14 items-center px-3">{header}</div>
                <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
                  <SidebarNav sections={sections} onNavigate={() => setMobileOpen(false)} />
                </nav>
                {footer ? <div className="border-t border-sidebar-border p-3">{footer}</div> : null}
              </SidebarContext>
            </SheetContent>
          </Sheet>
          <div className="min-w-0 flex-1">{header}</div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
