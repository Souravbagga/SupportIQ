import type { NavIconName } from "./nav-icons";

export type NavItem = {
  label: string;
  href: string;
  /** Name of an icon in `nav-icons.ts` (plain text, so it can come from a Server Component). */
  icon: NavIconName;
  /** Feature not built yet: shown disabled with a "Soon" badge, never as a working link. */
  comingSoon?: boolean;
  /** Only highlight when the path matches exactly (e.g. the dashboard root). */
  exact?: boolean;
  /** Other paths this item stays highlighted on (e.g. Inbox for ticket pages). */
  alsoActiveOn?: string[];
};

export type NavSection = {
  label?: string;
  items: NavItem[];
};
