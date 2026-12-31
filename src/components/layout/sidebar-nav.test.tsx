import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";

import type { NavItem, NavSection } from "./nav-types";
import { SidebarContext } from "./sidebar-context";
import { isNavItemActive, SidebarNav } from "./sidebar-nav";

vi.mock("next/navigation", () => ({ usePathname: () => "/w/acme/settings/members" }));

const sections: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/w/acme", icon: "dashboard", exact: true },
      { label: "Inbox", href: "/w/acme/inbox", icon: "inbox", comingSoon: true },
    ],
  },
  {
    label: "Workspace",
    items: [{ label: "Settings", href: "/w/acme/settings", icon: "settings" }],
  },
];

function renderNav(collapsed = false) {
  return render(
    <TooltipProvider>
      <SidebarContext value={{ collapsed }}>
        <SidebarNav sections={sections} />
      </SidebarContext>
    </TooltipProvider>,
  );
}

describe("SidebarNav", () => {
  it("marks the current section as the active page", () => {
    renderNav();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });

  it("shows unbuilt features as disabled, never as links", () => {
    renderNav();
    expect(screen.queryByRole("link", { name: /inbox/i })).not.toBeInTheDocument();
    expect(screen.getByText("Soon")).toBeInTheDocument();
    expect(screen.getByText("(coming soon)")).toBeInTheDocument();
  });

  it("keeps link names for screen readers when collapsed", () => {
    renderNav(true);
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument();
    expect(screen.queryByText("Workspace")).not.toBeInTheDocument();
    expect(screen.queryByText("Soon")).not.toBeInTheDocument();
  });
});

describe("isNavItemActive", () => {
  const item: NavItem = { label: "Settings", href: "/w/acme/settings", icon: "settings" };

  it("matches the item and its sub-pages", () => {
    expect(isNavItemActive(item, "/w/acme/settings")).toBe(true);
    expect(isNavItemActive(item, "/w/acme/settings/members")).toBe(true);
  });

  it("doesn't match a different path that only shares a prefix", () => {
    expect(isNavItemActive(item, "/w/acme/settings-old")).toBe(false);
  });

  it("matches exact items only on the exact path", () => {
    const dashboard = { ...item, href: "/w/acme", exact: true };
    expect(isNavItemActive(dashboard, "/w/acme")).toBe(true);
    expect(isNavItemActive(dashboard, "/w/acme/inbox")).toBe(false);
  });

  it("also matches the extra paths an item lists", () => {
    const inbox: NavItem = {
      label: "Inbox",
      href: "/w/acme/inbox",
      icon: "inbox",
      alsoActiveOn: ["/w/acme/tickets"],
    };
    expect(isNavItemActive(inbox, "/w/acme/tickets/42")).toBe(true);
    expect(isNavItemActive(inbox, "/w/acme/tickets-archive")).toBe(false);
  });
});
