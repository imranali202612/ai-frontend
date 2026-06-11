"use client";

import { MotionInView, MotionItem, MotionStagger } from "@/components/motion/primitives";
import { GlassCard } from "@/components/ui/glass-card";

const ROWS = [
  { metric: "Time to launch a winback", manual: "2–4 hours", mia: "< 60 seconds" },
  { metric: "Audience selection", manual: "Spreadsheet guesswork", mia: "RFM + live segments" },
  { metric: "Message personalization", manual: "One blast to everyone", mia: "Per-guest copy variants" },
  { metric: "Coupon + order link", manual: "Manual setup each time", mia: "Auto from POS + API" },
  { metric: "Revenue attribution", manual: "Unknown / anecdotal", mia: "POS coupon match + funnel" },
  { metric: "Compliance gates", manual: "Hope you remembered", mia: "Quiet hours, caps, STOP built-in" },
] as const;

export function ComparisonTable() {
  return (
    <section id="compare" className="relative py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh-chiron-light dark:bg-mesh-chiron opacity-30 dark:opacity-60" />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <MotionInView className="text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            The <span className="gradient-text-brand">MIA difference</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            See how autonomous restaurant intelligence compares to manual marketing when the lunch rush
            never shows up.
          </p>
        </MotionInView>

        <MotionStagger className="mt-10">
          <GlassCard className="overflow-hidden p-0">
            <div className="grid grid-cols-3 border-b border-border/60 bg-muted/30 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:px-6">
              <span>Metric</span>
              <span className="text-center">Manual</span>
              <span className="text-center text-primary">With MIA</span>
            </div>
            {ROWS.map((row) => (
              <MotionItem key={row.metric}>
                <div className="grid grid-cols-3 gap-2 border-b border-border/40 px-4 py-4 text-sm last:border-0 sm:px-6">
                  <span className="font-medium">{row.metric}</span>
                  <span className="text-center text-muted-foreground">{row.manual}</span>
                  <span className="text-center font-medium text-primary">{row.mia}</span>
                </div>
              </MotionItem>
            ))}
          </GlassCard>
        </MotionStagger>
      </div>
    </section>
  );
}
