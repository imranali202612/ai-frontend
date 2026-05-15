import {
  BarChart3,
  Building2,
  GitBranch,
  GitCompare,
  LayoutDashboard,
  Megaphone,
  PlusCircle,
  Settings,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/lib/auth/roles";

export interface NavSection {
  label: string;
  items: NavItem[];
}

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match?: "exact" | "prefix";
}

export const ADMIN_NAV: NavSection[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, match: "exact" },
      { href: "/admin/users", label: "Users", icon: Users, match: "prefix" },
    ],
  },
  {
    label: "Pilot operations",
    items: [
      { href: "/admin/branches", label: "Restaurants", icon: Building2, match: "prefix" },
      { href: "/admin/decisions", label: "Decisions", icon: Sparkles, match: "prefix" },
      { href: "/admin/executions", label: "Pipeline runs", icon: GitBranch, match: "prefix" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings, match: "prefix" },
    ],
  },
];

export const STUDIO_NAV: NavSection[] = [
  {
    label: "Workspace",
    items: [
      { href: "/studio", label: "Campaigns", icon: Megaphone, match: "exact" },
      { href: "/studio/campaigns/new", label: "Create campaign", icon: PlusCircle, match: "prefix" },
      { href: "/studio/audience", label: "Your customers", icon: Users, match: "prefix" },
      { href: "/studio/performance", label: "Campaign history", icon: BarChart3, match: "prefix" },
      { href: "/studio/compare", label: "Compare campaigns", icon: GitCompare, match: "prefix" },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/studio/settings", label: "Settings", icon: Settings, match: "prefix" },
    ],
  },
];

export function navForRole(role: UserRole): NavSection[] {
  return role === "admin" ? ADMIN_NAV : STUDIO_NAV;
}
