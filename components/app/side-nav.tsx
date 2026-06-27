"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";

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

const STORAGE_KEY = "mia.sidebar.collapsed";

export function SideNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const sections: NavSection[] = navForRole(user.role);
  const [collapsed, setCollapsed] = useState(false);

  // Restore + persist the collapsed preference.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const home = user.role === "admin" ? "/admin" : "/studio";
  const initial = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <aside
      className={cn(
        "studio-sidebar relative sticky top-0 hidden h-dvh shrink-0 flex-col self-start transition-[width] duration-300 ease-out lg:flex",
        collapsed ? "w-[4.75rem]" : "w-64",
      )}
    >
      {/* Floating edge toggle — the clear, modern open/close affordance. */}
      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand" : "Collapse"}
        className="absolute -right-3 top-[4.55rem] z-30 grid size-6 place-items-center rounded-full border border-border/70 bg-background text-muted-foreground shadow-md transition-all duration-200 hover:scale-110 hover:border-brand/50 hover:text-primary"
      >
        <ChevronLeft
          className={cn(
            "size-3.5 transition-transform duration-300",
            collapsed && "rotate-180",
          )}
        />
      </button>

      {/* Header — wordmark (expanded) or app tile (collapsed). */}
      <div
        className={cn(
          "flex h-[4.5rem] shrink-0 items-center border-b border-border/40",
          collapsed ? "justify-center px-2" : "px-4",
        )}
      >
        {collapsed ? (
          <Link
            href={home}
            aria-label="MIA"
            className="block transition-transform duration-200 hover:scale-105"
          >
            <Image
              src="/brand/mia-tile-light.png"
              alt="MIA"
              width={128}
              height={128}
              priority
              className="size-10 rounded-2xl shadow-sm ring-1 ring-border/50 dark:hidden"
            />
            <Image
              src="/brand/mia-tile-dark.png"
              alt="MIA"
              width={128}
              height={128}
              priority
              className="hidden size-10 rounded-2xl shadow-sm ring-1 ring-white/10 dark:block"
            />
          </Link>
        ) : (
          <Brand href={home} heightClass="h-8" />
        )}
      </div>

      {/* Nav */}
      <nav
        className={cn(
          "min-h-0 flex-1 space-y-6 overflow-y-auto py-5",
          collapsed ? "px-2" : "px-2.5",
        )}
      >
        {sections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
                {section.label}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href, item.match);
                const showPendingBadge = user.role === "business" && item.href === "/studio";
                return (
                  <li key={item.href} className={cn(collapsed && "flex justify-center")}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "studio-nav-item group relative flex items-center rounded-xl text-[13px] transition-all duration-200",
                        collapsed ? "size-11 justify-center" : "gap-3 px-3 py-2.5",
                        active
                          ? "studio-nav-item-active font-semibold"
                          : "font-medium text-foreground/70 hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      {active && !collapsed && (
                        <motion.span
                          layoutId="studio-nav-indicator"
                          className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-gradient-to-b from-brand-bright to-primary shadow-[0_0_10px] shadow-brand/40"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      {active && collapsed && (
                        <motion.span
                          layoutId="studio-nav-indicator-collapsed"
                          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-brand/40"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      <item.icon
                        className={cn(
                          "size-[18px] shrink-0 stroke-[1.6] transition-transform duration-200 group-hover:scale-110",
                          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground/80",
                        )}
                      />
                      {!collapsed && <span className="flex-1">{item.label}</span>}
                      {showPendingBadge && !collapsed && (
                        <PendingApprovalBadge branchId={user.branchId} />
                      )}
                      {showPendingBadge && collapsed && (
                        <PendingApprovalBadge
                          branchId={user.branchId}
                          className="absolute -right-0.5 -top-0.5 inline-flex size-4 min-w-4 items-center justify-center rounded-full bg-[oklch(0.88_0.06_65)] text-[9px] font-bold text-[oklch(0.45_0.1_55)] shadow-sm ring-1 ring-[oklch(0.75_0.08_60)]/40 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-500/30"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer — user + sign out */}
      <div className="shrink-0 border-t border-border/40 p-3">
        {!collapsed ? (
          <>
            <div className="mb-2 flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-brand text-sm font-semibold text-primary-foreground shadow-sm">
                {initial}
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
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span
              className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-brand text-sm font-semibold text-primary-foreground shadow-sm"
              title={user.name || user.email}
            >
              {initial}
            </span>
            <SignOutButton collapsed />
          </div>
        )}
      </div>
    </aside>
  );
}
