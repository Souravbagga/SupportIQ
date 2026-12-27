import { Plus, UserPlus } from "lucide-react";
import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import type { NavSection } from "@/components/layout/nav-types";
import { UserMenu } from "@/components/layout/user-menu";
import { WorkspaceBadge } from "@/components/layout/workspace-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { UserMenuItemsDemo } from "../_components/interactive-demos";

export const metadata: Metadata = { title: "App layout preview · SupportIQ" };

// Navigation as it will look in the real app. Features not built yet are marked "Soon".
const nav: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/dev/ui/shell", icon: "dashboard", exact: true },
      { label: "Inbox", href: "#", icon: "inbox", comingSoon: true },
      { label: "Tickets", href: "#", icon: "tickets", comingSoon: true },
      { label: "Customers", href: "#", icon: "customers", comingSoon: true },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "Knowledge base", href: "#", icon: "knowledge", comingSoon: true },
      { label: "Team", href: "#", icon: "team", comingSoon: true },
      { label: "Analytics", href: "#", icon: "analytics", comingSoon: true },
      { label: "Settings", href: "#", icon: "settings", comingSoon: true },
    ],
  },
];

export default function AppShellPreviewPage() {
  return (
    <AppShell
      header={<WorkspaceBadge name="Acme Store" />}
      sections={nav}
      footer={
        <UserMenu name="Jordan Lee" email="jordan@acme.example">
          <UserMenuItemsDemo />
        </UserMenu>
      }
    >
      <div className="space-y-8">
        <p className="rounded-lg border border-info/20 bg-info/5 px-3 py-2 text-xs text-info">
          Design preview with sample names. The real dashboard is built in Module 1.5.
        </p>

        <PageHeader
          title="Good morning, Jordan"
          description="Here's what needs your attention today."
          actions={
            <Button>
              <Plus data-icon="inline-start" />
              New ticket
            </Button>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Open tickets", "Waiting on customer", "Avg. first response", "Resolved today"].map(
            (label) => (
              <Card key={label}>
                <CardHeader>
                  <CardDescription>{label}</CardDescription>
                  <CardTitle className="text-2xl text-muted-foreground/60">—</CardTitle>
                </CardHeader>
              </Card>
            ),
          )}
        </div>

        <EmptyState
          icon={UserPlus}
          title="Invite your team"
          description="Metrics appear here once tickets start coming in. Start by inviting the agents who'll answer them."
          action={<Button size="sm">Invite teammates</Button>}
        />
      </div>
    </AppShell>
  );
}
