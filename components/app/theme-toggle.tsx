"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Theme switcher button + dropdown.
 *
 * The previous implementation rendered Sun + Moon icons stacked with
 * absolute positioning and used CSS `scale` + `rotate` to crossfade
 * between them. In Chrome (and some flavours of Edge) this produced
 * a visibly garbled glyph because the absolute Moon icon wasn't
 * anchored inside a `relative` container and ended up overlapping
 * the Sun by a few pixels — making the icon look broken even when
 * one of the two was supposed to be invisible.
 *
 * We now render exactly one icon at a time based on the resolved
 * theme. The `mounted` gate is preserved so server / client output
 * matches and React doesn't hydrate-error on the initial paint.
 */
export function ThemeToggle() {
  const { setTheme, theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Always render the SAME shell on server + first client paint so
  // hydration matches. We pick the real icon only after `mounted` is
  // true (post-hydration).
  const ActiveIcon = !mounted
    ? Monitor
    : resolvedTheme === "dark"
    ? Moon
    : theme === "system"
    ? Monitor
    : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Toggle theme"
          suppressHydrationWarning
        >
          <ActiveIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme("light")} aria-current={theme === "light"}>
          <Sun className="mr-2 size-4" /> Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")} aria-current={theme === "dark"}>
          <Moon className="mr-2 size-4" /> Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")} aria-current={theme === "system"}>
          <Monitor className="mr-2 size-4" /> System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
