"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "framer-motion";

import { Brand } from "@/components/app/brand";
import { Magnetic } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "How it works", href: "#how" },
  { label: "The agents", href: "#agents" },
  { label: "Attribution", href: "#attribution" },
  { label: "Compliance", href: "#compliance" },
];

/**
 * Scroll-reactive marketing header.
 *
 * At the top it floats transparently over the hero aurora; the moment you
 * scroll it condenses into a frosted-glass bar (blur + hairline border +
 * soft shadow), shrinks its height, and reveals a brand-gradient reading-
 * progress line. A live "autonomous · agents on watch" pulse reinforces that
 * MIA is an always-on agentic product, not a static dashboard.
 */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    mass: 0.2,
  });
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  return (
    <motion.header
      initial={false}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color,backdrop-filter] duration-300 ease-out",
        scrolled
          ? "border-b border-border/60 bg-background/70 shadow-[0_10px_40px_-18px_oklch(0.375_0.059_201.7/0.4)] backdrop-blur-xl saturate-150"
          : "border-b border-transparent bg-transparent",
      )}
    >
      {/* Reading-progress line */}
      <motion.div
        style={{ scaleX: progress }}
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-brand-bright via-brand to-brand-deep"
      />

      <div
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 transition-all duration-300 sm:px-6",
          scrolled ? "h-14" : "h-20",
        )}
      >
        {/* Brand + agentic live pill */}
        <div className="flex items-center gap-3">
          <Brand heightClass={cn("transition-all duration-300", scrolled ? "h-7" : "h-8")} />
          <span className="hidden items-center gap-1.5 rounded-full border border-brand/25 bg-brand/[0.07] px-2.5 py-1 text-[11px] font-medium text-primary backdrop-blur-sm md:inline-flex">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-bright opacity-70" />
              <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
            </span>
            Autonomous · 5 agents on watch
          </span>
        </div>

        {/* Center nav (desktop) */}
        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="group relative rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
              <span className="absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-brand to-brand-bright transition-transform duration-300 group-hover:scale-x-100" />
            </Link>
          ))}
        </nav>

        {/* CTAs */}
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Magnetic>
            <Button asChild size="sm" className="shine">
              <Link href="/login">
                Open Studio <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </Magnetic>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <motion.nav
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur-xl lg:hidden"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </motion.nav>
      )}
    </motion.header>
  );
}
