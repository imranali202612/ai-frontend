"use client";

import { BrainCircuit, Coins, Radar, ShieldCheck, Wand2 } from "lucide-react";

import { MotionFloat, MotionInView, MotionItem, MotionStagger } from "@/components/motion/primitives";
import { GlassCard } from "@/components/ui/glass-card";

const AGENTS = [
  { name: "Detect", role: "Trigger radar", icon: Radar, tone: "from-brand/25 to-brand-bright/10" },
  { name: "Decide", role: "RFM intelligence", icon: BrainCircuit, tone: "from-indigo-500/25 to-violet-500/10" },
  { name: "Draft", role: "Content writer", icon: Wand2, tone: "from-emerald-500/25 to-teal-500/10" },
  { name: "Offer", role: "Coupon selector", icon: Coins, tone: "from-amber-500/25 to-orange-500/10" },
  { name: "Guard", role: "Policy & safety", icon: ShieldCheck, tone: "from-rose-500/25 to-pink-500/10" },
] as const;

export function FiveAgentsStrip() {
  return (
    <section className="relative overflow-hidden border-y border-border/60 py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh-chiron opacity-40 dark:opacity-100" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <MotionInView className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            Five agents, one campaign
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Every slowdown gets a <span className="gradient-text-brand">full team</span> — not a template blast.
          </h2>
          <p className="mt-3 text-muted-foreground">
            MIA&apos;s pipeline mirrors a specialist panel: detect the dip, pick the audience, choose the
            offer, write the copy, and run policy checks — before you ever see a draft.
          </p>
        </MotionInView>

        <MotionStagger className="mt-12 flex flex-wrap justify-center gap-4">
          {AGENTS.map((agent) => (
            <MotionItem key={agent.name}>
              <MotionFloat>
                <GlassCard className="card-lift flex w-36 flex-col items-center gap-2 p-5 text-center sm:w-40">
                  <div
                    className={`grid size-14 place-items-center rounded-2xl bg-gradient-to-br ${agent.tone} text-primary`}
                  >
                    <agent.icon className="size-6" />
                  </div>
                  <div className="text-sm font-semibold">{agent.name}</div>
                  <div className="text-xs text-muted-foreground">{agent.role}</div>
                </GlassCard>
              </MotionFloat>
            </MotionItem>
          ))}
        </MotionStagger>

        <MotionInView className="mt-8 text-center text-sm text-muted-foreground">
          Consensus-driven outreach in minutes — with your one-tap approval before send.
        </MotionInView>
      </div>
    </section>
  );
}
