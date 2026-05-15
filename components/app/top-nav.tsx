"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";

import { Brand } from "@/components/app/brand";
import { SignOutButton } from "@/components/app/sign-out-button";
import { ThemeToggle } from "@/components/app/theme-toggle";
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

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
            <Menu className="size-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex w-72 flex-col p-0">
          <SheetHeader className="border-b border-border/60 px-4 py-3">
            <SheetTitle>
              <Brand href={user.role === "admin" ? "/admin" : "/studio"} />
            </SheetTitle>
          </SheetHeader>
          <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
            {sections.map((section) => (
              <div key={section.label}>
                <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {section.label}
                </p>
                <ul className="space-y-0.5">
                  {section.items.map((item) => {
                    const active = isActive(pathname, item.href, item.match);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition",
                            active
                              ? "bg-accent text-accent-foreground font-medium"
                              : "text-foreground/80 hover:bg-accent/60",
                          )}
                        >
                          <item.icon className="size-4 shrink-0" />
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-border/60 p-3">
            <div className="mb-2 px-1">
              <p className="truncate text-sm font-medium">{user.name || user.email}</p>
              <p className="text-xs capitalize text-muted-foreground">
                {user.role}
                {user.branchId && ` · branch ${user.branchId}`}
              </p>
            </div>
            <SignOutButton />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 items-center gap-3">
        <Brand href={user.role === "admin" ? "/admin" : "/studio"} className="lg:hidden" />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
      </div>
    </header>
  );
}
