import {
  BarChart3,
  BookOpen,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Ticket,
  Users,
  UsersRound,
} from "lucide-react";

/**
 * Icons available to the sidebar, referenced by name.
 *
 * Navigation is defined in Server Components (layouts), and React can't pass
 * component functions from the server to the client sidebar. So nav items carry
 * an icon *name* (plain text), and the client looks the icon up here.
 */
export const navIcons = {
  dashboard: LayoutDashboard,
  inbox: Inbox,
  tickets: Ticket,
  customers: Users,
  knowledge: BookOpen,
  team: UsersRound,
  analytics: BarChart3,
  settings: Settings,
} satisfies Record<string, LucideIcon>;

export type NavIconName = keyof typeof navIcons;
