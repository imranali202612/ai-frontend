"use client";

import type { ReactNode } from "react";

import { CountUp } from "@/components/ui/count-up";
import { InvestorCard, InvestorCardContent } from "@/components/ui/investor-card";
import { cn } from "@/lib/utils";

type MetricTone = "primary" | "info" | "good" | "warn";

const TONE: Record<
  MetricTone,
  { card: string; icon: string; value: string }
> = {
  primary: {
    card: "from-primary/[0.06] via-card to-card",
    icon: "bg-gradient-to-br from-primary to-[oklch(0.45_0.08_210)] text-primary-foreground shadow-primary/20",
    value: "gradient-text-brand",
  },
  info: {
    card: "from-sky-500/[0.06] via-card to-card",
    icon: "bg-gradient-to-br from-sky-500 to-sky-600 text-white shadow-sky-500/25",
    value: "text-sky-700 dark:text-sky-300",
  },
  good: {
    card: "from-emerald-500/[0.06] via-card to-card",
    icon: "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-emerald-500/25",
    value: "text-emerald-700 dark:text-emerald-300",
  },
  warn: {
    card: "from-amber-500/[0.06] via-card to-card",
    icon: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/25",
    value: "text-amber-700 dark:text-amber-300",
  },
};

export function MetricTile({
  icon,
  label,
  value,
  tone = "primary",
  highlight,
  suffix,
  prefix,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  tone?: MetricTone;
  highlight?: boolean;
  suffix?: string;
  prefix?: string;
}) {
  const t = TONE[tone];
  return (
    <InvestorCard
      accent={highlight}
      className={cn("bg-gradient-to-br", t.card, highlight && "ring-1 ring-primary/15")}
    >
      <InvestorCardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {label}
          </p>
          <p className={cn("mt-2 text-3xl font-bold tabular-nums tracking-tight", t.value)}>
            {prefix}
            <CountUp value={value} />
            {suffix}
          </p>
        </div>
        <div
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl shadow-md ring-1 ring-black/5",
            t.icon,
          )}
        >
          {icon}
        </div>
      </InvestorCardContent>
    </InvestorCard>
  );
}
