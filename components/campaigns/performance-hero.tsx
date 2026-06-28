"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DollarSign,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";

import { SpotlightCard } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
import { Skeleton } from "@/components/ui/skeleton";

interface CampaignAttribution {
  orders_count: number;
  gross_revenue: number;
  response_rate: number | null;
  window_state: string;
}

interface CampaignRow {
  decision_id: string;
  logged_at: string;
  audience_size: number;
  channel_sms: number;
  channel_email: number;
  dispatch_mode: string;
  attribution: CampaignAttribution | null;
}

interface PerformanceResponse {
  branch_id: string;
  lookback_days: number;
  summary: {
    total_campaigns: number;
    dispatched: number;
    simulated: number;
    attributed_orders: number;
    attributed_revenue: number;
    last_campaign_at: string | null;
  };
  campaigns: CampaignRow[];
}

/**
 * "Is MIA paying for itself?" — branch-level ROI hero card.
 *
 * Aggregates the per-decision campaign performance into the four KPIs an
 * operator + CEO actually care about: attributed revenue, attributed
 * orders, response rate, and ROI multiple over estimated MIA cost.
 *
 * Hidden gracefully when the branch has no historical campaigns at all,
 * since an empty card is noisier than no card.
 */
export function PerformanceHero({
  branchId,
  initialData,
}: {
  branchId: string | number;
  /** When provided (preview harness / SSR), render immediately and skip the fetch. */
  initialData?: PerformanceResponse;
}) {
  const [data, setData] = useState<PerformanceResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState(false);
  // Bumping this re-runs the fetch effect (used by the Retry button).
  const [reloadKey, setReloadKey] = useState(0);

  // Retry: surface the loading state immediately, then re-trigger the effect.
  const retry = useCallback(() => {
    setError(false);
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    fetch(`/api/proxy/branches/${encodeURIComponent(String(branchId))}/campaign-performance?days=30`)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load performance (${r.status})`);
        return r.json();
      })
      .then((j) => {
        if (!cancelled) setData(j as PerformanceResponse | null);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, initialData, reloadKey]);

  // First-load skeleton: mirror the real card shell, header, and 4 KPI tiles so
  // there is zero layout shift when the numbers arrive. Only on first load —
  // refetches keep the last data visible (guarded by !data).
  if (loading && !data) {
    return (
      <Card className="surface anim-fade-up relative overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-emerald-500/5">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-brand to-emerald-400" />
        <CardContent className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <Skeleton className="size-9 rounded-xl" />
            <div className="min-w-0 space-y-1.5">
              <Skeleton className="h-3.5 w-32 rounded-md" />
              <Skeleton className="h-2.5 w-44 rounded-md" />
            </div>
            <Skeleton className="ml-auto h-6 w-32 rounded-full" />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/70 bg-background/80 p-3.5 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-2.5 w-20 rounded-md" />
                  <Skeleton className="size-4 rounded-md" />
                </div>
                <Skeleton className="mt-2 h-7 w-24 rounded-md" />
                <Skeleton className="mt-1.5 h-2.5 w-28 rounded-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="surface anim-fade-up border-amber-500/30 bg-amber-500/[0.06]">
        <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                Couldn’t load 30-day performance
              </p>
              <p className="text-xs text-amber-700/80 dark:text-amber-300/80">
                This is usually a brief hiccup. Try again in a moment.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={retry}
            disabled={loading}
            className="shrink-0 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
          >
            {loading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.summary.total_campaigns === 0) {
    // Brand-new restaurants need to see SOMETHING here so the dashboard
    // doesn't look broken. We render a gentle "first-impression" hero
    // instead of hiding the whole strip.
    return (
      <Card className="surface anim-fade-up relative overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-emerald-500/5">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
          <div className="aurora-field" />
        </div>
        <CardContent className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
              <TrendingUp className="size-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">Welcome — your performance dashboard lives here</h2>
              <p className="text-xs text-muted-foreground">
                MIA will populate revenue, orders, response rate, and ROI multiple here as soon as
                you ship your first live campaign. Until then, generate previews any time from the
                <span className="px-1 font-mono">Create campaign</span> button above.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
            0 campaigns · 30-day window
          </span>
        </CardContent>
      </Card>
    );
  }

  const totalSent = data.campaigns.reduce(
    (acc, c) => acc + (c.dispatch_mode === "live_send" ? c.channel_sms + c.channel_email : 0),
    0,
  );
  const cost = totalSent * 0.005; // rough blended SMS+email
  const revenue = data.summary.attributed_revenue;
  const orders = data.summary.attributed_orders;
  const dispatched = data.summary.dispatched;
  const simulated = data.summary.simulated;
  const roiMultiple = cost > 0 ? revenue / cost : null;
  const responseRate =
    totalSent > 0 ? (orders / totalSent) : null;

  const hasLive = dispatched > 0;

  return (
    <Card className="surface anim-fade-up relative overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-emerald-500/5">
      {/* Thin brand accent rail along the top edge for a premium framed feel. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-brand to-emerald-400" />
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50">
        <div className="aurora-field" />
      </div>
      <CardContent className="p-5">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
            <TrendingUp className="size-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold leading-tight">MIA performance</h2>
            <p className="text-[11px] text-muted-foreground">Attributed results · last 30 days</p>
          </div>
          <span
            className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              hasLive
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-border/50 bg-background/60 text-muted-foreground"
            }`}
          >
            <span className={`size-1.5 rounded-full ${hasLive ? "bg-emerald-500 pulse-ring" : "bg-muted-foreground/40"}`} />
            {dispatched} live · {simulated} simulated
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <Kpi
            accent
            icon={<DollarSign className="size-4 text-emerald-500" />}
            label="Revenue attributed"
            value={<CountUp value={revenue} format="currency" decimals={2} />}
            sub={orders > 0 ? `$${(revenue / orders).toFixed(2)} avg ticket` : "no attributed orders yet"}
          />
          <Kpi
            icon={<ShoppingBag className="size-4 text-primary" />}
            label="Orders attributed"
            value={<CountUp value={orders} />}
            sub={`across ${dispatched} live dispatch${dispatched === 1 ? "" : "es"}`}
          />
          <Kpi
            icon={<TrendingUp className="size-4 text-sky-500" />}
            label="Response rate"
            value={responseRate !== null ? <CountUp value={responseRate} format="percent" decimals={1} /> : "—"}
            sub={totalSent > 0 ? `${totalSent} messages sent live` : "no live sends yet"}
          />
          <Kpi
            icon={<Sparkles className="size-4 text-amber-500" />}
            label="ROI multiple"
            value={roiMultiple !== null ? <CountUp value={roiMultiple} suffix="x" decimals={1} /> : "—"}
            sub={cost > 0 ? `$${cost.toFixed(2)} estimated cost` : "$0 cost — all simulations"}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function Kpi({
  icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: string;
  /** Highlight the headline KPI (revenue) with a brand-tinted surface. */
  accent?: boolean;
}) {
  return (
    <SpotlightCard
      className={`card-lift rounded-xl border p-3.5 backdrop-blur-sm ${
        accent
          ? "border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.10] to-background"
          : "border-border/70 bg-background/80"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon}
      </div>
      <p
        className={`mt-1.5 text-2xl font-bold tabular-nums tracking-tight sm:text-[1.7rem] ${
          accent ? "gradient-text-brand" : ""
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{sub}</p>}
    </SpotlightCard>
  );
}
