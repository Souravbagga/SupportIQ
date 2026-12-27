import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ListSkeleton } from "@/components/shared/list-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { ColorPalette, SpacingAndRadius, TypeScale } from "./_components/foundations";
import {
  ButtonDemo,
  FormDemo,
  OverlayDemo,
  StatesDemo,
  ToastDemo,
  ToggleDemo,
} from "./_components/interactive-demos";
import { ShowcaseSection } from "./_components/showcase-section";

export const metadata: Metadata = { title: "Design system · SupportIQ" };

// Sample rows for the preview only; real tickets arrive in Phase 2.
const sampleTickets = [
  {
    id: 1042,
    subject: "Package arrived damaged",
    customer: "Maya Chen",
    status: "Open",
    priority: "Urgent",
  },
  {
    id: 1041,
    subject: "Refund not received",
    customer: "Liam Patel",
    status: "Pending",
    priority: "High",
  },
  {
    id: 1039,
    subject: "How do I change my email?",
    customer: "Ana Souza",
    status: "Resolved",
    priority: "Normal",
  },
] as const;

const statusVariant = { Open: "info", Pending: "warning", Resolved: "success" } as const;
const priorityVariant = { Urgent: "destructive", High: "warning", Normal: "secondary" } as const;

const sections = [
  ["colors", "Colors"],
  ["typography", "Typography"],
  ["spacing", "Spacing"],
  ["buttons", "Buttons"],
  ["badges", "Badges"],
  ["forms", "Forms"],
  ["cards", "Cards"],
  ["table", "Table"],
  ["tabs", "Tabs"],
  ["overlays", "Overlays"],
  ["toasts", "Toasts"],
  ["avatars", "Avatars"],
  ["states", "States"],
] as const;

export default function DesignSystemPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Design system"
          description="Every building block of the SupportIQ interface. Internal preview with sample content. Not visible in production."
          actions={
            <Button asChild variant="outline">
              <Link href="/dev/ui/shell">
                App layout preview
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          }
        />

        <nav aria-label="Sections" className="mt-6 flex flex-wrap gap-1.5">
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-12">
          <ShowcaseSection
            id="colors"
            title="Colors"
            description="One brand color, cool neutrals, and four status colors."
          >
            <ColorPalette />
          </ShowcaseSection>

          <ShowcaseSection
            id="typography"
            title="Typography"
            description="Geist Sans for the interface, Geist Mono for IDs and code."
          >
            <TypeScale />
          </ShowcaseSection>

          <ShowcaseSection id="spacing" title="Spacing, radius and shadow">
            <SpacingAndRadius />
          </ShowcaseSection>

          <ShowcaseSection id="buttons" title="Buttons">
            <ButtonDemo />
          </ShowcaseSection>

          <ShowcaseSection
            id="badges"
            title="Badges"
            description="Ticket status and priority labels."
          >
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Normal</Badge>
              <Badge variant="info">Open</Badge>
              <Badge variant="warning">Pending</Badge>
              <Badge variant="success">Resolved</Badge>
              <Badge variant="destructive">Urgent</Badge>
              <Badge variant="outline">Billing</Badge>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            id="forms"
            title="Forms"
            description="Validated with Zod. Submit the empty form to see error messages."
          >
            <div className="space-y-8">
              <FormDemo />
              <div className="border-t pt-6">
                <ToggleDemo />
              </div>
              <div className="grid max-w-xl gap-3 border-t pt-6 sm:grid-cols-2">
                <Input placeholder="Placeholder text" aria-label="Placeholder example" />
                <Input disabled placeholder="Disabled" aria-label="Disabled example" />
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection id="cards" title="Cards">
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardDescription>Open tickets</CardDescription>
                  <CardTitle className="text-2xl tabular-nums">24</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">Sample value</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Avg. first response</CardDescription>
                  <CardTitle className="text-2xl tabular-nums">18m</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">Sample value</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Invite your team</CardTitle>
                  <CardDescription>Agents can start answering tickets right away.</CardDescription>
                </CardHeader>
                <CardFooter>
                  <Button size="sm" variant="outline">
                    Invite
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </ShowcaseSection>

          <ShowcaseSection id="table" title="Table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead className="hidden sm:table-cell">Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sampleTickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{ticket.id}
                    </TableCell>
                    <TableCell className="font-medium">{ticket.subject}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {ticket.customer}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[ticket.status]}>{ticket.status}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={priorityVariant[ticket.priority]}>{ticket.priority}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ShowcaseSection>

          <ShowcaseSection id="tabs" title="Tabs">
            <Tabs defaultValue="open" className="max-w-md">
              <TabsList>
                <TabsTrigger value="open">Open</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="resolved">Resolved</TabsTrigger>
              </TabsList>
              <TabsContent value="open" className="pt-3 text-sm text-muted-foreground">
                Tickets waiting for an agent.
              </TabsContent>
              <TabsContent value="pending" className="pt-3 text-sm text-muted-foreground">
                Tickets waiting for the customer.
              </TabsContent>
              <TabsContent value="resolved" className="pt-3 text-sm text-muted-foreground">
                Tickets that are done.
              </TabsContent>
            </Tabs>
          </ShowcaseSection>

          <ShowcaseSection id="overlays" title="Dialogs, menus, tooltips and panels">
            <OverlayDemo />
          </ShowcaseSection>

          <ShowcaseSection
            id="toasts"
            title="Toast notifications"
            description="Appear at the bottom right."
          >
            <ToastDemo />
          </ShowcaseSection>

          <ShowcaseSection id="avatars" title="Avatars">
            <div className="flex items-center gap-6">
              <Avatar>
                <AvatarFallback>MC</AvatarFallback>
              </Avatar>
              <AvatarGroup>
                <Avatar>
                  <AvatarFallback>PS</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>AK</AvatarFallback>
                </Avatar>
              </AvatarGroup>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            id="states"
            title="Loading, empty and error states"
            description="Every list needs all three."
          >
            <div className="space-y-4">
              <ListSkeleton rows={3} withAvatar />
              <StatesDemo />
            </div>
          </ShowcaseSection>
        </div>
      </div>
    </div>
  );
}
