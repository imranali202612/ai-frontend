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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "How it works", href: "/#how" },
  { label: "The agents", href: "/#agents" },
  { label: "Platform", href: "/#platform" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Attribution", href: "/#attribution" },
];

/**
 * Scroll-reactive marketing header.
 *
 * At the very top it floats full-width and transparent over the hero aurora.
 * The moment you scroll, it detaches into a centered, rounded-full glass
 * "island" — narrower, lifted off the edges, frosted, with a hairline
 * gradient ring and a soft shadow. A live "autonomous · agents on watch"
 * pulse reinforces that MIA is an always-on agentic product, and a brand
 * reading-progress line tracks how far through the story you are.
 */
export function SiteHeader({ onDark = false }: { onDark?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    mass: 0.2,
  });
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  // Light (white) header treatment ONLY when floating over a dark/green hero
  // and not yet scrolled. On light pages (e.g. /contact) this stays false so
  // the nav + logo render in their normal dark colours.
  const lightOnDark = onDark && !scrolled;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Reading-progress line pinned to the very top of the viewport */}
      <motion.div
        style={{ scaleX: progress }}
        className="absolute inset-x-0 top-0 z-10 h-[2px] origin-left bg-gradient-to-r from-brand-bright via-brand to-brand-deep"
      />

      {/* The shell animates between a full-width bar (top) and a centered,
          rounded-full floating island (scrolled). */}
      <div
        className={cn(
          "mx-auto px-3 transition-all duration-500 ease-out sm:px-4",
          scrolled ? "max-w-5xl pt-2.5" : "max-w-6xl pt-0",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3 transition-all duration-500 ease-out",
            scrolled
              ? "h-[4.25rem] rounded-full border border-border/60 bg-background/75 pl-5 pr-3 shadow-[0_18px_55px_-20px_oklch(0.375_0.059_201.7/0.55)] backdrop-blur-xl saturate-150 dark:bg-background/60"
              : "h-20 rounded-none border border-transparent bg-transparent px-1",
          )}
        >
          {/* Brand — white wordmark over the green hero, colour wordmark once
              the header detaches into the light glass island. */}
          <div className={cn("flex items-center", lightOnDark && "dark")}>
            <Brand
              heightClass={cn(
                "transition-all duration-500",
                scrolled ? "h-8" : "h-9",
              )}
            />
          </div>

          {/* Center nav (desktop) */}
          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "group relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  lightOnDark
                    ? "text-white/80 hover:text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n.label}
                <span className="absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-brand to-brand-bright transition-transform duration-300 group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          {/* CTAs */}
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className={cn(
                "hidden sm:inline-flex",
                lightOnDark && "text-white hover:bg-white/10 hover:text-white",
              )}
            >
              <Link href="/contact?topic=demo">Book a demo</Link>
            </Button>
            <Button asChild size="sm" className="shine rounded-full">
              <Link href="/login">
                Open Studio <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className={cn(
                "grid size-9 place-items-center rounded-lg transition-colors lg:hidden",
                lightOnDark
                  ? "text-white/90 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <motion.nav
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-3 mt-2 overflow-hidden rounded-2xl border border-border/60 bg-background/95 p-2 shadow-xl backdrop-blur-xl lg:hidden"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setMenuOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          <div className="mt-2 grid gap-2 border-t border-border/60 pt-3">
            <Button asChild variant="outline" className="w-full rounded-xl">
              <Link href="/contact?topic=demo" onClick={() => setMenuOpen(false)}>
                Book a demo
              </Link>
            </Button>
            <Button asChild className="shine w-full rounded-xl">
              <Link href="/login" onClick={() => setMenuOpen(false)}>
                Open Studio <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
        </motion.nav>
      )}
    </header>
  );
}
