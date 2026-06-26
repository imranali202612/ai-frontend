"use client";

import { BrainCircuit, Coins, Radar, ShieldCheck, Wand2 } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";

const AGENTS = [
  {
    name: "Detect",
    role: "Trigger radar",
    icon: Radar,
    tone: "from-brand to-brand-bright",
    shadow: "shadow-brand/30",
  },
  {
    name: "Decide",
    role: "RFM intelligence",
    icon: BrainCircuit,
    tone: "from-indigo-500 to-violet-500",
    shadow: "shadow-violet-500/30",
  },
  {
    name: "Draft",
    role: "Content writer",
    icon: Wand2,
    tone: "from-emerald-500 to-teal-500",
    shadow: "shadow-emerald-500/30",
  },
  {
    name: "Offer",
    role: "Coupon selector",
    icon: Coins,
    tone: "from-amber-500 to-orange-500",
    shadow: "shadow-amber-500/30",
  },
  {
    name: "Guard",
    role: "Policy & safety",
    icon: ShieldCheck,
    tone: "from-rose-500 to-pink-500",
    shadow: "shadow-rose-500/30",
  },
] as const;

export function FiveAgentsStrip() {
  const reduce = useReducedMotion();

  return (
    <section id="agents" className="relative scroll-mt-24 overflow-hidden border-y border-border/60 py-20 sm:py-24">
      {/* Light mode: clean surface with a faint aurora so the heading + teal
          accent stay crisp. Dark mode: the rich pine mesh. */}
      <div className="pointer-events-none absolute inset-0 -z-10 hidden bg-mesh-chiron dark:block" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-background via-muted/20 to-background dark:hidden" />
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-55">
        <div className="aurora-field" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            Five agents, one campaign
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Every slowdown gets a{" "}
            <span className="gradient-text-brand">full team</span> — not a
            template blast.
          </h2>
          <p className="mt-3 text-muted-foreground">
            MIA&apos;s pipeline mirrors a specialist panel: detect the dip, pick
            the audience, choose the offer, write the copy, and run policy
            checks — before you ever see a draft.
          </p>
        </Reveal>

        {/* Animated pipeline */}
        <div className="relative mt-16">
          {/* Connector rail (md+) with a traveling pulse */}
          <div className="pointer-events-none absolute inset-x-[10%] top-9 hidden h-px md:block">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />
            {!reduce && (
              <motion.div
                className="absolute top-1/2 size-2 -translate-y-1/2 rounded-full bg-brand-bright shadow-[0_0_16px_4px] shadow-brand-bright/50"
                animate={{ left: ["0%", "100%"] }}
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            )}
          </div>

          <Stagger
            className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 md:flex md:items-start md:justify-between md:gap-2"
            gap={0.12}
          >
            {AGENTS.map((agent, i) => (
              <StaggerItem
                key={agent.name}
                className="flex flex-col items-center text-center md:w-1/5"
              >
                <motion.div
                  className="group relative"
                  animate={reduce ? undefined : { y: [0, -8, 0] }}
                  transition={{
                    duration: 5 + i * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.3,
                  }}
                >
                  <span className="pulse-ring absolute inset-0 rounded-2xl text-brand/40" />
                  <div
                    className={`relative grid size-[4.5rem] place-items-center rounded-2xl bg-gradient-to-br ${agent.tone} text-white shadow-xl ${agent.shadow} ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-110`}
                  >
                    <agent.icon className="size-7" />
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-background text-[10px] font-bold text-primary shadow ring-1 ring-border">
                      {i + 1}
                    </span>
                  </div>
                </motion.div>
                <div className="mt-4 text-sm font-semibold">{agent.name}</div>
                <div className="text-xs text-muted-foreground">{agent.role}</div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>

        <Reveal
          delay={0.2}
          className="mt-12 text-center text-sm text-muted-foreground"
        >
          Consensus-driven outreach in minutes — with your one-tap approval
          before send.
        </Reveal>
      </div>
    </section>
  );
}
