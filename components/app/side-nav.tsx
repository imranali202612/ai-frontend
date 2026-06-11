"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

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
    <aside className="studio-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col self-start lg:flex">
      <div className="flex h-[4.5rem] shrink-0 items-center border-b border-border/40 px-5">
        <Brand href={user.role === "admin" ? "/admin" : "/studio"} compact />
      </div>

      <nav className="min-h-0 flex-1 space-y-7 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match);
                const showPendingBadge =
                  user.role === "business" && item.href === "/studio";
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "studio-nav-item group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200",
                        active ? "studio-nav-item-active" : "text-foreground/70 hover:text-foreground",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-nav-indicator"
                          className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-primary"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      <item.icon
                        className={cn(
                          "size-[18px] shrink-0 stroke-[1.6]",
                          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground/80",
                        )}
                      />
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

      <div className="shrink-0 border-t border-border/40 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-[oklch(0.45_0.08_210)] text-sm font-semibold text-primary-foreground shadow-sm">
            {(user.name || user.email).slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user.name || user.email}</span>
            <span className="block truncate text-xs capitalize text-muted-foreground">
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
