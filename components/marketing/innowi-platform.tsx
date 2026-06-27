"use client";

import Image from "next/image";
import {
  Bike,
  Boxes,
  ChefHat,
  CreditCard,
  Gift,
  LayoutDashboard,
  QrCode,
  Smartphone,
  Sparkles,
  Tablet,
} from "lucide-react";

import { Reveal, SpotlightCard, Stagger, StaggerItem } from "@/components/motion/primitives";

/**
 * "Part of the Innowi platform" — positions MIA as the marketing brain wired
 * into the systems Innowi restaurants already run (POS, online ordering,
 * kiosk, KDS, QR, loyalty…). The narrative: MIA never starts from a cold
 * list — it acts on the live order + guest signal the platform already
 * captures. Strong credibility + ecosystem story for operators and investors.
 */

const SOURCES = [
  { name: "Restaurant POS", role: "Every check & item", icon: CreditCard },
  { name: "Online Ordering", role: "Web & delivery orders", icon: Bike },
  { name: "Kiosk Ordering", role: "Self-serve covers", icon: Tablet },
  { name: "Kitchen Display", role: "Live throughput", icon: ChefHat },
  { name: "Tabletop QR", role: "Dine-in guest data", icon: QrCode },
  { name: "Management App", role: "On-the-go control", icon: Smartphone },
  { name: "Loyalty & Rewards", role: "Repeat-guest signal", icon: Gift },
  { name: "OrderHub", role: "Aggregated channels", icon: Boxes },
  { name: "InnowiDash", role: "Owner reporting", icon: LayoutDashboard },
] as const;

export function InnowiPlatform() {
  return (
    <section
      id="platform"
      className="relative scroll-mt-24 overflow-hidden border-b border-border/60 bg-muted/20"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-40">
        <div className="aurora-field" />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3" />
            Part of the Innowi platform
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            MIA doesn&rsquo;t start from a cold list. It&rsquo;s wired into your
            whole restaurant.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Every order, guest, and visit Innowi&rsquo;s systems capture becomes
            live signal MIA acts on — so the moment something slows down, it
            already knows who to bring back and why.
          </p>
        </Reveal>

        {/* MIA brain — the highlighted active node */}
        <Reveal delay={0.1} className="mx-auto mt-12 max-w-3xl">
          <div className="gradient-border surface relative overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <div className="relative shrink-0">
                <span className="pulse-ring absolute inset-0 rounded-2xl text-brand/40" />
                <Image
                  src="/brand/mia-logo-mark.png"
                  alt="MIA"
                  width={160}
                  height={160}
                  className="relative size-16 rounded-2xl shadow-xl shadow-brand/30 ring-1 ring-white/20"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                  Marketing Intelligence Agent
                </p>
                <h3 className="mt-1 text-xl font-semibold tracking-tight">
                  MIA — the marketing brain of the platform
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  The autonomous layer that turns Innowi&rsquo;s operational data
                  into recovered revenue — with your one-tap approval before
                  anything reaches a guest.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mx-auto mt-10 max-w-md text-center text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Fed by the systems you already run
        </p>

        {/* Data sources feeding MIA */}
        <Stagger
          className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3"
          gap={0.06}
        >
          {SOURCES.map((s) => (
            <StaggerItem key={s.name}>
              <SpotlightCard className="surface card-lift group flex h-full items-center gap-3 rounded-2xl p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                  <s.icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">
                    {s.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {s.role}
                  </span>
                </span>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal
          delay={0.15}
          className="mt-10 text-center text-sm text-muted-foreground"
        >
          One platform from order to outreach — trusted by{" "}
          <span className="font-semibold text-foreground">300+ restaurants</span>{" "}
          serving{" "}
          <span className="font-semibold text-foreground">30M+ guests</span>.
        </Reveal>
      </div>
    </section>
  );
}
