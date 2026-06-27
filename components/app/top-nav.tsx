"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";

import { Brand } from "@/components/app/brand";
import { PendingApprovalBadge } from "@/components/app/pending-approval-badge";
import { SignOutButton } from "@/components/app/sign-out-button";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navForRole } from "@/components/app/nav-config";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth/roles";

function isActive(pathname: string, href: string, match: "exact" | "prefix" = "prefix") {
  if (match === "exact") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const sections = navForRole(user.role);
  const home = user.role === "admin" ? "/admin" : "/studio";
  const initial = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/40 bg-background/80 px-4 backdrop-blur-xl lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
            <Menu className="size-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex w-[17rem] flex-col p-0">
          <SheetHeader className="border-b border-border/50 px-4 py-4">
            <SheetTitle>
              <Brand href={home} heightClass="h-8" />
            </SheetTitle>
          </SheetHeader>

          <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
            {sections.map((section) => (
              <div key={section.label}>
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
                  {section.label}
                </p>
                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const active = isActive(pathname, item.href, item.match);
                    const showPendingBadge = user.role === "business" && item.href === "/studio";
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "studio-nav-item group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-200",
                            active
                              ? "studio-nav-item-active font-semibold"
                              : "font-medium text-foreground/70 hover:bg-muted/70 hover:text-foreground",
                          )}
                        >
                          {active && (
                            <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-gradient-to-b from-brand-bright to-primary shadow-[0_0_10px] shadow-brand/40" />
                          )}
                          <item.icon
                            className={cn(
                              "size-[18px] shrink-0 stroke-[1.6]",
                              active ? "text-primary" : "text-muted-foreground group-hover:text-foreground/80",
                            )}
                          />
                          <span className="flex-1">{item.label}</span>
                          {showPendingBadge && <PendingApprovalBadge branchId={user.branchId} />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-border/50 p-3">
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
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 items-center">
        <Brand href={home} heightClass="h-8" />
      </div>
    </header>
  );
}
