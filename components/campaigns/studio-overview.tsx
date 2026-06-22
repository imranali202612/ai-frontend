"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Megaphone,
  MousePointerClick,
  Radar,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

import {
  Reveal,
  SpotlightCard,
  Stagger,
  StaggerItem,
} from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { cn } from "@/lib/utils";

export interface StudioOverviewData {
  /** Optional override; otherwise derived from the visitor's local time. */
  greeting?: string;
  userName: string;
  watching: number;
  pendingCount: number;
  metrics: {
    totalCampaigns: number;
    readyForReview: number;
    audienceAnalyzed: number;
    activeRestaurants: number;
  };
  performance?: {
    sent: number;
    clicked: number;
    ordered: number;
    revenue: number;
  };
}

/**
 * The operator's "command center" — a calm, confident snapshot of what MIA is
 * doing and the single most important thing to do right now. Designed to be
 * the first thing an operator sees between rushes.
 */
export function StudioOverview({ data }: { data: StudioOverviewData }) {
  const hasPending = data.pendingCount > 0;

  // Derive a time-of-day greeting on the client to avoid SSR/tz mismatch.
  const [greeting, setGreeting] = useState(data.greeting ?? "Welcome back");
  useEffect(() => {
    if (data.greeting) return;
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, [data.greeting]);

  return (
    <div className="space-y-6">
      {/* Hero command card */}
      <Reveal direction="up">
        <SpotlightCard className="surface relative overflow-hidden rounded-3xl">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-70">
            <div className="aurora-field" />
          </div>
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-bright opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand" />
                </span>
                MIA is live · watching {data.watching}{" "}
                {data.watching === 1 ? "restaurant" : "restaurants"}
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
                {greeting},{" "}
                <span className="gradient-text-brand">{data.userName}</span>.
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                {hasPending ? (
                  <>
                    MIA spotted an opportunity and drafted everything for you.{" "}
                    <span className="font-medium text-foreground">
                      {data.pendingCount}{" "}
                      {data.pendingCount === 1 ? "campaign is" : "campaigns are"}{" "}
                      waiting for your one-tap approval.
                    </span>
                  </>
                ) : (
                  <>
                    Everything is running smoothly. MIA is watching your pace
                    minute by minute and will draft outreach the moment a
                    slowdown appears.
                  </>
                )}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {hasPending ? (
                  <Button asChild size="lg" className="shine">
                    <Link href="/studio#ready">
                      Review {data.pendingCount}{" "}
                      {data.pendingCount === 1 ? "campaign" : "campaigns"}
                      <ArrowRight className="ml-1 size-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="lg" className="shine">
                    <Link href="/studio/campaigns/new">
                      <Sparkles className="mr-1.5 size-4" />
                      Create a campaign
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" size="lg">
                  <Link href="/studio/performance">
                    <BarChart3 className="mr-1.5 size-4" />
                    View performance
                  </Link>
                </Button>
              </div>
            </div>

            {/* Approval / status panel */}
            <div
              className={cn(
                "rounded-2xl border p-5",
                hasPending
                  ? "border-primary/30 bg-primary/[0.04]"
                  : "border-emerald-500/25 bg-emerald-500/[0.04]",
              )}
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-xl text-white shadow-md",
                    hasPending
                      ? "bg-gradient-to-br from-primary to-brand shadow-primary/25"
                      : "bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25",
                  )}
                >
                  {hasPending ? (
                    <ShieldCheck className="size-4" />
                  ) : (
                    <Radar className="size-4" />
                  )}
                </span>
                {hasPending ? "Awaiting your approval" : "All clear"}
              </div>
              <p className="mt-3 text-4xl font-bold tabular-nums tracking-tight">
                <span className="gradient-text-brand">
                  <CountUp value={hasPending ? data.pendingCount : data.watching} />
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasPending
                  ? "campaigns ready to send to your guests"
                  : "restaurants actively monitored, 24/7"}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border/50 pt-4 text-center">
                <MiniStat label="Detect" />
                <MiniStat label="Decide" />
                <MiniStat label="Draft" active={hasPending} />
              </div>
            </div>
          </div>
        </SpotlightCard>
      </Reveal>

      {/* Metric tiles */}
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.08}>
        <OverviewMetric
          label="Total campaigns"
          value={data.metrics.totalCampaigns}
          icon={<Megaphone className="size-4" />}
          tone="primary"
        />
        <OverviewMetric
          label="Ready for review"
          value={data.metrics.readyForReview}
          icon={<Building2 className="size-4" />}
          tone="warn"
        />
        <OverviewMetric
          label="Audience analyzed"
          value={data.metrics.audienceAnalyzed}
          icon={<Users className="size-4" />}
          tone="info"
        />
        <OverviewMetric
          label="Active restaurants"
          value={data.metrics.activeRestaurants}
          icon={<BarChart3 className="size-4" />}
          tone="good"
        />
      </Stagger>

      {/* Performance snapshot */}
      {data.performance && (
        <Reveal direction="up">
          <SpotlightCard className="surface rounded-3xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Performance this week</p>
                  <p className="text-xs text-muted-foreground">
                    Real attribution from your POS
                  </p>
                </div>
              </div>
              <Button asChild size="sm" variant="ghost">
                <Link href="/studio/performance">
                  Details <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <PerfStat
                icon={<Megaphone className="size-4" />}
                label="Sent"
                value={data.performance.sent}
              />
              <PerfStat
                icon={<MousePointerClick className="size-4" />}
                label="Clicked"
                value={data.performance.clicked}
                tone="violet"
              />
              <PerfStat
                icon={<ShoppingBag className="size-4" />}
                label="Ordered"
                value={data.performance.ordered}
                tone="amber"
              />
              <PerfStat
                icon={<TrendingUp className="size-4" />}
                label="Revenue"
                value={data.performance.revenue}
                prefix="$"
                tone="emerald"
              />
            </div>
          </SpotlightCard>
        </Reveal>
      )}
    </div>
  );
}

function MiniStat({ label, active }: { label: string; active?: boolean }) {
  return (
    <div>
      <span
        className={cn(
          "mx-auto block h-1 w-full rounded-full",
          active ? "bg-brand" : "bg-border",
        )}
      />
      <span className="mt-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

const METRIC_TONE = {
  primary: { icon: "from-primary to-brand shadow-primary/25", value: "gradient-text-brand" },
  info: { icon: "from-sky-500 to-sky-600 shadow-sky-500/25", value: "text-sky-700 dark:text-sky-300" },
  good: { icon: "from-emerald-500 to-emerald-600 shadow-emerald-500/25", value: "text-emerald-700 dark:text-emerald-300" },
  warn: { icon: "from-amber-500 to-orange-500 shadow-amber-500/25", value: "text-amber-700 dark:text-amber-300" },
} as const;

function OverviewMetric({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: keyof typeof METRIC_TONE;
}) {
  const t = METRIC_TONE[tone];
  return (
    <StaggerItem>
      <SpotlightCard className="surface card-lift flex h-full items-start justify-between gap-3 rounded-2xl p-5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {label}
          </p>
          <p className={cn("mt-2 text-3xl font-bold tabular-nums tracking-tight", t.value)}>
            <CountUp value={value} />
          </p>
        </div>
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ring-1 ring-black/5",
            t.icon,
          )}
        >
          {icon}
        </span>
      </SpotlightCard>
    </StaggerItem>
  );
}

function PerfStat({
  icon,
  label,
  value,
  prefix,
  tone = "primary",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  prefix?: string;
  tone?: "primary" | "violet" | "amber" | "emerald";
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  }[tone];
  return (
    <div className="rounded-2xl border border-border/50 bg-muted/20 p-4">
      <span className={cn("inline-flex size-8 items-center justify-center rounded-lg", toneClass)}>
        {icon}
      </span>
      <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight">
        {prefix}
        <CountUp value={value} />
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
