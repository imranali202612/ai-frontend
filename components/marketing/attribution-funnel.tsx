"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const STEPS = [
  { label: "Sent · 238", value: 100, tone: "from-slate-400 to-slate-500" },
  { label: "Delivered · 232", value: 97, tone: "from-sky-400 to-sky-500" },
  { label: "Opened · 168", value: 71, tone: "from-violet-400 to-violet-500" },
  { label: "Clicked · 87", value: 37, tone: "from-fuchsia-400 to-fuchsia-500" },
  {
    label: "Ordered · 41 · $1,247",
    value: 17,
    tone: "from-emerald-400 to-emerald-500",
  },
] as const;

/**
 * Closed-loop attribution funnel. Bars grow from 0 to their width the first
 * time the card scrolls into view, staggered top-to-bottom.
 */
export function AttributionFunnel() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();

  return (
    <div className="relative">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(60%_60%_at_50%_50%,oklch(0.74_0.10_140/0.18),transparent_70%)] blur-2xl" />
      <div
        ref={ref}
        className="surface space-y-4 rounded-3xl p-6 shadow-xl shadow-emerald-500/5"
      >
        {STEPS.map((step, i) => (
          <div key={step.label}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium">{step.label}</span>
              <motion.span
                className="tabular-nums text-muted-foreground"
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : {}}
                transition={{ delay: 0.3 + i * 0.12 }}
              >
                {step.value}%
              </motion.span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${step.tone}`}
                initial={{ width: reduce ? `${step.value}%` : 0 }}
                animate={inView ? { width: `${step.value}%` } : {}}
                transition={{
                  duration: 0.9,
                  ease: [0.22, 1, 0.36, 1],
                  delay: reduce ? 0 : 0.15 + i * 0.12,
                }}
              />
            </div>
          </div>
        ))}
        <p className="pt-2 text-center text-[11px] text-muted-foreground">
          Sample data · Real campaigns show the same shape, attributed to your
          POS
        </p>
      </div>
    </div>
  );
}
