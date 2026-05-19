"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand } from "@/components/app/brand";
import { PendingApprovalBadge } from "@/components/app/pending-approval-badge";
import { SignOutButton } from "@/components/app/sign-out-button";
import { navForRole, type NavSection } from "@/components/app/nav-config";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth/roles";

function isActive(pathname: string, href: string, match: "exact" | "prefix" = "prefix") {
  if (match === "exact") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SideNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const sections: NavSection[] = navForRole(user.role);

  return (
    // Sticky-positioned sidebar so the sign-out + account block stays visible
    // no matter how far the user has scrolled the main content. `h-dvh` pins
    // the sidebar to the viewport height; the inner `<nav>` scrolls
    // independently if the menu ever overflows.
    <aside className="sticky top-0 hidden h-dvh self-start border-r border-border/60 bg-sidebar text-sidebar-foreground lg:flex lg:w-64 lg:flex-col">
      <div className="flex h-20 shrink-0 items-center px-4">
        <Brand href={user.role === "admin" ? "/admin" : "/studio"} />
      </div>
      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-sidebar-foreground/60">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match);
                // The pending-approvals badge is rendered inline next to
                // the operator's "Campaigns" landing link — that's the
                // page they jump to to action a pending decision. We
                // deliberately don't surface the badge on every nav
                // item (it would dilute the signal). Admin role has its
                // own decisions inbox, but the badge there is currently
                // less actionable so we hold off until ops asks.
                const showPendingBadge =
                  user.role === "business" && item.href === "/studio";
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                      )}
                    >
                      <item.icon className="size-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {showPendingBadge && (
                        <PendingApprovalBadge branchId={user.branchId} />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-sidebar-border/60 p-3">
        <div className="mb-2 flex items-center gap-2 px-1">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-[oklch(0.55_0.1_205)] text-sm font-semibold text-primary-foreground">
            {(user.name || user.email).slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-sidebar-foreground">
              {user.name || user.email}
            </span>
            <span className="block truncate text-xs capitalize text-sidebar-foreground/60">
              {user.role}
              {user.branchId && ` · branch ${user.branchId}`}
            </span>
          </span>
        </div>
        <SignOutButton />
      </div>
    </aside>
  );
}
