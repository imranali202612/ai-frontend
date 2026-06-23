"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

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

  return (
    <aside
      className={cn(
        "studio-sidebar sticky top-0 hidden h-dvh shrink-0 flex-col self-start transition-[width] duration-200 lg:flex",
        collapsed ? "w-[4.5rem]" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex h-[4.5rem] shrink-0 border-b border-border/40",
          collapsed ? "flex-col items-center justify-center gap-1.5 px-1" : "items-center justify-between px-3",
        )}
      >
        {collapsed ? (
          <Link
            href={user.role === "admin" ? "/admin" : "/studio"}
            aria-label="MIA"
            className="block"
          >
            <Image
              src="/brand/mia-wordmark-light.png"
              alt="MIA"
              width={484}
              height={181}
              priority
              className="h-6 w-auto dark:hidden"
            />
            <Image
              src="/brand/mia-wordmark-dark.png"
              alt="MIA"
              width={484}
              height={181}
              priority
              className="hidden h-6 w-auto dark:block"
            />
          </Link>
        ) : (
          <div className="pl-2">
            <Brand href={user.role === "admin" ? "/admin" : "/studio"} heightClass="h-8" />
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand" : "Collapse"}
          className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
        </button>
      </div>

      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-2 py-5">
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
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "studio-nav-item group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-200",
                        collapsed && "justify-center px-0",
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
                      <item.icon
                        className={cn(
                          "size-[18px] shrink-0 stroke-[1.6] transition-transform duration-200 group-hover:scale-110",
                          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground/80",
                        )}
                      />
                      {!collapsed && <span className="flex-1">{item.label}</span>}
                      {showPendingBadge && !collapsed && <PendingApprovalBadge branchId={user.branchId} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border/40 p-3">
        {!collapsed ? (
          <>
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-brand text-sm font-semibold text-primary-foreground shadow-sm">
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
          </>
        ) : (
          <div
            className="mx-auto grid size-9 place-items-center rounded-full bg-gradient-to-br from-primary to-brand text-sm font-semibold text-primary-foreground shadow-sm"
            title={user.name || user.email}
          >
            {(user.name || user.email).slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>
    </aside>
  );
}
