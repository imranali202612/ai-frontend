"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Crown,
  DollarSign,
  Filter,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";

import {
  MotionItem,
  MotionStagger,
  SpotlightCard,
} from "@/components/motion/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ChartDonut,
  SegmentLegendRow,
  segmentDotClass,
} from "@/components/ui/chart-donut";
import {
  InvestorCard,
  InvestorCardContent,
  InvestorCardHeader,
  InvestorCardTitle,
} from "@/components/ui/investor-card";
import { StatusPill } from "@/components/campaigns/status-pill";
import { TriggerBadge } from "@/components/campaigns/trigger-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRestaurantDateTime,
} from "@/lib/utils/format";
import type { BusinessCampaign, BusinessCampaignStatus } from "@/lib/business/types";
import type { BranchPerformance } from "@/lib/api/schemas";

/**
 * Investor-grade Campaign History page.
 *
 * Shows everything an operator (or investor watching over their shoulder)
 * needs to answer:
 *
 *   - "How many campaigns has MIA proposed for this restaurant?"
 *   - "Over what time window?"
 *   - "Which customer segments did MIA target?"
 *   - "What was the outcome of each one?"
 *   - "How many of MIA's proposals did we approve?"
 *
 * The page is fully client-side filtered over a server-rendered list of
 * campaigns. No backend round-trip on filter change → snappy demo UX.
 *
 * Visualisations are pure SVG/CSS — no chart libraries — to keep bundle
 * size honest and the look consistent with the rest of the app.
 */

type RangeKey = "today" | "7d" | "30d" | "90d" | "all";

interface RangeOption {
  id: RangeKey;
  label: string;
  shortLabel: string;
  days: number | null; // null = all-time
}

const RANGE_OPTIONS: RangeOption[] = [
  { id: "today", label: "Today", shortLabel: "Today", days: 1 },
  { id: "7d", label: "Last 7 days", shortLabel: "7d", days: 7 },
  { id: "30d", label: "Last 30 days", shortLabel: "30d", days: 30 },
  { id: "90d", label: "Last 90 days", shortLabel: "90d", days: 90 },
  { id: "all", label: "All time", shortLabel: "All", days: null },
];

const SEGMENT_LABELS: Record<string, { label: string; color: string }> = {
  VIP: { label: "VIP", color: "text-amber-600 dark:text-amber-400" },
  LOYAL: { label: "Loyal", color: "text-emerald-600 dark:text-emerald-400" },
  REGULAR: { label: "Regular", color: "text-sky-600 dark:text-sky-400" },
  NEW: { label: "New", color: "text-pink-600 dark:text-pink-400" },
  OCCASIONAL: { label: "Occasional", color: "text-violet-600 dark:text-violet-400" },
  AT_RISK: { label: "At-risk", color: "text-orange-600 dark:text-orange-400" },
  LOST: { label: "Lost", color: "text-rose-600 dark:text-rose-400" },
};

const STATUS_OUTCOME: Record<BusinessCampaignStatus, { label: string; tone: "good" | "neutral" | "warn" | "bad" }> = {
  approved_test: { label: "Approved", tone: "good" },
  ready_for_review: { label: "Pending approval", tone: "warn" },
  generating: { label: "Generating", tone: "neutral" },
  no_offer: { label: "Skipped", tone: "neutral" },
  blocked: { label: "Blocked", tone: "bad" },
  draft: { label: "Draft", tone: "neutral" },
};

const TONE_CHIP: Record<"good" | "neutral" | "warn" | "bad", string> = {
  good: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  neutral: "bg-muted text-muted-foreground border-border",
  warn: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  bad: "bg-destructive/10 text-destructive border-destructive/25",
};

interface AttributionTotals {
  campaigns: number;
  orders: number;
  gross_revenue: number;
  net_revenue: number;
  unique_customers: number;
}

interface AttributionSummary {
  branch_id: string;
  window_days: number;
  totals: AttributionTotals;
  by_method: Record<string, { orders: number; net_revenue: number }>;
  last_attribution_run_at: string | null;
  empty: boolean;
  empty_reason: string | null;
}

interface PerformanceClientProps {
  campaigns: BusinessCampaign[];
  branchId: string | null;
  branchName: string;
  branchTimezone: string;
  /**
   * Real engagement signal from `GET /api/branches/{id}/campaign-performance`.
   * Optional + nullable so the page degrades gracefully (still shows the
   * campaign log) if the backend call fails or the branch id is unknown.
   */
  performance: BranchPerformance | null;
}

export function PerformanceClient({ campaigns, branchId, branchName, branchTimezone, performance }: PerformanceClientProps) {
  const [range, setRange] = useState<RangeKey>("30d");
  const [statusFilter, setStatusFilter] = useState<BusinessCampaignStatus | "all">("all");
  // Per-trigger filter — operators ask "show me only birthday campaigns" /
  // "only big-spender plateaus" all the time. Empty Set means no trigger
  // filter applied (all trigger types pass).
  const [triggerFilter, setTriggerFilter] = useState<Set<string>>(() => new Set());

  // The unique set of trigger types that actually appear in this branch's
  // history, ordered by frequency descending. Drives the chip row so we
  // never show a chip for a trigger that has zero matches.
  const triggerOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of campaigns) {
      const t = c.triggerType || "unknown";
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [campaigns]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const days = RANGE_OPTIONS.find((r) => r.id === range)?.days ?? null;
    const cutoff = days == null ? 0 : now - days * 86_400_000;
    return campaigns.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (triggerFilter.size > 0 && !triggerFilter.has(c.triggerType || "unknown")) return false;
      if (cutoff > 0) {
        const t = Date.parse(c.createdAt);
        if (Number.isFinite(t) && t < cutoff) return false;
      }
      return true;
    });
  }, [campaigns, range, statusFilter, triggerFilter]);

  const stats = useMemo(() => computeStats(filtered), [filtered]);

  function toggleTrigger(triggerType: string) {
    setTriggerFilter((prev) => {
      const next = new Set(prev);
      if (next.has(triggerType)) next.delete(triggerType);
      else next.add(triggerType);
      return next;
    });
  }

  return (
    <MotionStagger className="space-y-6">
      <MotionItem>
        <LiveEngagementCard performance={performance} />
      </MotionItem>

      {branchId && (
        <MotionItem>
          <MiaAttributedRevenueCard branchId={branchId} days={30} />
        </MotionItem>
      )}

      <MotionItem>
      <FilterBar
        range={range}
        statusFilter={statusFilter}
        totalCampaigns={campaigns.length}
        filteredCount={filtered.length}
        onRangeChange={setRange}
        onStatusChange={setStatusFilter}
      />
      </MotionItem>

      {triggerOptions.length > 1 && (
        <MotionItem>
        <TriggerFilterBar
          options={triggerOptions}
          selected={triggerFilter}
          onToggle={toggleTrigger}
          onClear={() => setTriggerFilter(new Set())}
        />
        </MotionItem>
      )}

      <MotionItem>
        <KpiTiles stats={stats} />
      </MotionItem>

      <div className="grid gap-6 lg:grid-cols-2">
        <MotionItem>
          <SegmentBreakdown stats={stats} />
        </MotionItem>
        <MotionItem>
          <OutcomeBreakdown stats={stats} />
        </MotionItem>
      </div>

      <MotionItem>
        <CampaignLogTable
          campaigns={filtered}
          branchName={branchName}
          branchTimezone={branchTimezone}
        />
      </MotionItem>
    </MotionStagger>
  );
}

// ---------------------------------------------------------------------------
// MIA-attributed revenue card — backed by mia-campaign-outcomes DDB which the
// attribution Lambda populates every 30 min. Separate from LiveEngagementCard
// (delivery / opens / clicks) because attribution is a downstream pipeline.
// ---------------------------------------------------------------------------

function MiaAttributedRevenueCard({
  branchId,
  days,
}: {
  branchId: string;
  days: number;
}) {
  const [data, setData] = useState<AttributionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fast read of the last-known attributed revenue.
  const load = useCallback(async (): Promise<AttributionSummary | null> => {
    const r = await fetch(
      `/api/proxy/branches/${encodeURIComponent(branchId)}/attribution-summary?days=${days}`,
      { cache: "no-store" },
    );
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as AttributionSummary;
  }, [branchId, days]);

  // Real-time recompute: runs the attribution join now (matches orders placed
  // since the last scan) and returns fresh numbers.
  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/proxy/branches/${encodeURIComponent(branchId)}/attribution/refresh?days=${days}`,
        { method: "POST", cache: "no-store" },
      );
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setData((await r.json()) as AttributionSummary);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRefreshing(false);
    }
  }, [branchId, days]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    load()
      .then((j) => {
        if (cancelled || !j) return;
        setData(j);
        // Kick a background recompute so the figure reflects orders placed
        // since the last scan — "real-time" without a manual click.
        void refresh();
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load, refresh]);

  return (
    <InvestorCard accent className="surface">
      <InvestorCardHeader className="border-b border-border/40 bg-emerald-500/[0.04]">
        <div>
          <InvestorCardTitle className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="size-4" />
            </span>
            Revenue attributed to MIA
          </InvestorCardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Last {days} days · Joins POS orders to MIA campaigns via
            <code className="mx-1 rounded bg-muted px-1 py-0.5 text-[10px]">coupon_id</code>
            and inbound UTM tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data?.last_attribution_run_at && (
            <Badge variant="outline" className="font-mono text-[11px]">
              Updated · {new Date(data.last_attribution_run_at).toLocaleTimeString()}
            </Badge>
          )}
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            title="Recompute attributed revenue in real time"
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </InvestorCardHeader>
      <InvestorCardContent className="pt-5">
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading attributed
            revenue...
          </div>
        )}
        {error && !loading && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
            <TriangleAlert className="mt-0.5 size-4 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-medium">Couldn&apos;t load attribution data</p>
              <p className="text-xs opacity-80">{error}</p>
            </div>
          </div>
        )}
        {data && !loading && data.empty && (
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border/60 bg-muted/20 p-8 text-center text-sm">
            <span className="grid size-10 place-items-center rounded-xl bg-muted/60 text-muted-foreground/50">
              <DollarSign className="size-5" />
            </span>
            <p className="font-medium">No attributed revenue yet</p>
            <p className="mt-0.5 max-w-sm text-xs text-muted-foreground">
              {data.empty_reason}
            </p>
          </div>
        )}
        {data && !loading && !data.empty && (
          <div className="grid gap-3 sm:grid-cols-4">
            <AttribTile
              label="Orders"
              value={formatNumber(data.totals.orders)}
              accent="emerald"
            />
            <AttribTile
              label="Gross revenue"
              value={formatCurrency(data.totals.gross_revenue)}
              accent="emerald"
            />
            <AttribTile
              label="Net revenue"
              value={formatCurrency(data.totals.net_revenue)}
              accent="emerald"
              emphasised
            />
            <AttribTile
              label="Unique customers"
              value={formatNumber(data.totals.unique_customers)}
            />
            <div className="sm:col-span-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium uppercase tracking-wider text-foreground/70">
                  Attribution breakdown:
                </span>
                {Object.entries(data.by_method).map(([method, m]) => (
                  <Badge key={method} variant="outline" className="font-mono text-[11px]">
                    {method === "coupon_id_join"
                      ? "By coupon"
                      : method === "click_then_order"
                        ? "Clicked → ordered"
                        : method === "referral_code_join"
                          ? "By UTM / referral"
                          : method}
                    {" · "}
                    {m.orders} orders · {formatCurrency(m.net_revenue)}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

function AttribTile({
  label,
  value,
  accent,
  emphasised,
}: {
  label: string;
  value: string;
  accent?: "emerald";
  emphasised?: boolean;
}) {
  return (
    <SpotlightCard
      className={cn(
        "card-lift rounded-2xl border p-4 shadow-sm",
        accent === "emerald"
          ? "border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] to-card"
          : "border-border/50 bg-background/70",
        emphasised && "ring-2 ring-emerald-400/40 shadow-emerald-500/10",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 text-2xl font-bold tabular-nums tracking-tight",
          accent === "emerald" && "text-emerald-700 dark:text-emerald-300",
        )}
      >
        {value}
      </p>
    </SpotlightCard>
  );
}

// ---------------------------------------------------------------------------
// Live engagement (clicks + POS attribution) — fed by the campaign-performance API
// ---------------------------------------------------------------------------

function LiveEngagementCard({ performance }: { performance: BranchPerformance | null }) {
  if (!performance) {
    return (
      <InvestorCard className="surface border-dashed">
        <InvestorCardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-muted-foreground">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary/70">
            <Activity className="size-5" />
          </span>
          <p className="font-medium text-foreground">Engagement is standing by</p>
          <p className="max-w-md">
            Live engagement metrics appear here the moment your first campaign
            sends and a customer taps the link.
          </p>
        </InvestorCardContent>
      </InvestorCard>
    );
  }

  const s = performance.summary;
  const ctr = s.overall_click_through_rate;
  const hasClickData = s.total_clicks > 0;
  const hasOrderData = s.attributed_orders > 0;

  return (
    <InvestorCard accent className="surface border-primary/20">
      <InvestorCardHeader className="border-b border-border/40 bg-primary/[0.03]">
        <div className="flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <InvestorCardTitle className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <TrendingUp className="size-4" />
            </span>
            Live engagement
          </InvestorCardTitle>
          <span className="text-[11px] text-muted-foreground">
            past {performance.lookback_days} days · {formatNumber(s.total_campaigns)} campaign
            {s.total_campaigns === 1 ? "" : "s"} · {formatNumber(s.dispatched)} dispatched live
          </span>
        </div>
      </InvestorCardHeader>
      <InvestorCardContent className="pt-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <LiveMetricTile
            icon={<Mail className="size-4" />}
            label="Messages delivered"
            value={formatNumber(s.total_delivered)}
            sub={
              s.total_delivered === 0
                ? "No messages dispatched yet in this window"
                : "SMS + email handed off to providers"
            }
            tone="info"
          />
          <LiveMetricTile
            icon={<MessageSquare className="size-4" />}
            label="Customers who clicked"
            value={formatNumber(s.unique_clickers)}
            sub={
              hasClickData
                ? `${formatNumber(s.total_clicks)} total clicks`
                : "Tracker armed — waiting for first tap"
            }
            tone={hasClickData ? "good" : "neutral"}
            highlight={hasClickData}
          />
          <LiveMetricTile
            icon={<Activity className="size-4" />}
            label="Click-through rate"
            value={ctr == null ? "—" : formatPercent(ctr)}
            sub={
              ctr == null
                ? "Will compute once delivered ≥ 1"
                : ctr >= 0.05
                ? "Healthy engagement"
                : ctr >= 0.01
                ? "Typical SMS engagement"
                : "Below typical — review copy or segments"
            }
            tone={ctr != null && ctr >= 0.05 ? "good" : ctr != null && ctr >= 0.01 ? "info" : "neutral"}
          />
          <LiveMetricTile
            icon={<Crown className="size-4" />}
            label="Attributed orders"
            value={formatNumber(s.attributed_orders)}
            sub={
              hasOrderData
                ? `${formatCurrency(s.attributed_revenue)} revenue captured`
                : "Needs MIA coupons minted in POS"
            }
            tone={hasOrderData ? "good" : "neutral"}
            highlight={hasOrderData}
          />
        </div>
        <EngagementFunnel
          delivered={s.total_delivered}
          clicked={s.unique_clickers}
          ordered={s.attributed_orders}
          revenue={s.attributed_revenue}
        />
        {!hasOrderData && (
          <p className="mt-3 rounded-md border border-dashed border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Note on attribution:</span> MIA mints
            per-campaign coupon codes like <code className="font-mono">MIA6574H</code>.
            Order attribution turns on as soon as those codes appear in the POS
            <code className="font-mono"> coupon</code> table — until then click-through is the
            cleanest signal we can show.
          </p>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

function LiveMetricTile({
  icon,
  label,
  value,
  sub,
  tone = "neutral",
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "good" | "warn" | "info";
  highlight?: boolean;
}) {
  const toneAccent: Record<NonNullable<typeof tone>, string> = {
    neutral: "bg-muted text-muted-foreground",
    good: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warn: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };
  return (
    <div
      className={cn(
        "rounded-xl border bg-gradient-to-br from-background/80 to-card p-4 transition hover:shadow-md",
        highlight ? "border-primary/30 shadow-md shadow-primary/10 ring-1 ring-primary/10" : "border-border/50",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg shadow-sm", toneAccent[tone])}>
          {icon}
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Engagement funnel — Delivered → Clicked → Ordered, bars fill in on mount.
// Pure presentation: widths are derived from the same summary numbers shown
// in the tiles above (delivered is the 100% base). No new data is fetched.
// ---------------------------------------------------------------------------

function EngagementFunnel({
  delivered,
  clicked,
  ordered,
  revenue,
}: {
  delivered: number;
  clicked: number;
  ordered: number;
  revenue: number;
}) {
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Nothing dispatched yet — skip the funnel entirely (the tiles + note cover it).
  if (delivered <= 0) return null;

  const pct = (n: number) => Math.max(0, Math.min(100, (n / delivered) * 100));
  const steps: Array<{
    key: string;
    label: string;
    value: number;
    detail: string;
    bar: string;
    width: number;
  }> = [
    {
      key: "delivered",
      label: "Delivered",
      value: delivered,
      detail: "100%",
      bar: "from-sky-400 to-sky-500",
      width: 100,
    },
    {
      key: "clicked",
      label: "Clicked",
      value: clicked,
      detail: formatPercent(delivered === 0 ? 0 : clicked / delivered),
      bar: "from-violet-400 to-fuchsia-500",
      width: pct(clicked),
    },
    {
      key: "ordered",
      label: "Ordered",
      value: ordered,
      detail:
        revenue > 0 ? `${formatCurrency(revenue)} attributed` : "awaiting POS match",
      bar: "from-emerald-400 to-emerald-500",
      width: pct(ordered),
    },
  ];

  return (
    <div className="mt-5 rounded-2xl border border-border/50 bg-muted/15 p-4">
      <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        <Activity className="size-3" />
        Engagement funnel · delivered to ordered
      </p>
      <div className="space-y-3">
        {steps.map((step, i) => (
          <div key={step.key}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium">
                {step.label}
                <span className="ml-1.5 tabular-nums text-muted-foreground">
                  {formatNumber(step.value)}
                </span>
              </span>
              <span className="tabular-nums text-[11px] text-muted-foreground">
                {step.detail}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted ring-1 ring-border/40">
              <div
                className={cn(
                  "h-full rounded-full bg-gradient-to-r transition-[width] duration-[900ms] ease-out",
                  step.bar,
                )}
                style={{
                  width: filled ? `${step.width}%` : "0%",
                  transitionDelay: `${i * 120}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Filter bar
// ---------------------------------------------------------------------------

function FilterBar({
  range,
  statusFilter,
  totalCampaigns,
  filteredCount,
  onRangeChange,
  onStatusChange,
}: {
  range: RangeKey;
  statusFilter: BusinessCampaignStatus | "all";
  totalCampaigns: number;
  filteredCount: number;
  onRangeChange: (r: RangeKey) => void;
  onStatusChange: (s: BusinessCampaignStatus | "all") => void;
}) {
  return (
    <InvestorCard className="surface">
      <InvestorCardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Filter className="size-3.5" />
            Time range
          </span>
          <div className="flex flex-wrap gap-1 rounded-xl border border-border/50 bg-muted/30 p-1 shadow-inner">
            {RANGE_OPTIONS.map((opt) => {
              const active = opt.id === range;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRangeChange(opt.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition",
                    active
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                  )}
                  aria-pressed={active}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Showing <span className="font-medium text-foreground">{formatNumber(filteredCount)}</span> of{" "}
            {formatNumber(totalCampaigns)} campaigns
          </span>
          {statusFilter !== "all" && (
            <Button size="sm" variant="ghost" onClick={() => onStatusChange("all")}>
              <X className="mr-1 size-3.5" />
              Clear status filter
            </Button>
          )}
        </div>
      </InvestorCardContent>
    </InvestorCard>
  );
}

// ---------------------------------------------------------------------------
// KPI tiles
// ---------------------------------------------------------------------------

interface ComputedStats {
  totalCampaigns: number;
  customersAnalyzed: number;
  customersApproved: number;
  customersBlocked: number;
  smsCount: number;
  emailCount: number;
  approvalRate: number;
  reachRate: number;
  triggerCounts: Record<string, number>;
  outcomeCounts: Record<BusinessCampaignStatus, number>;
  segmentReach: Record<string, number>;
  segmentCustomers: Record<string, number>;
}

function computeStats(campaigns: BusinessCampaign[]): ComputedStats {
  const stats: ComputedStats = {
    totalCampaigns: campaigns.length,
    customersAnalyzed: 0,
    customersApproved: 0,
    customersBlocked: 0,
    smsCount: 0,
    emailCount: 0,
    approvalRate: 0,
    reachRate: 0,
    triggerCounts: {},
    outcomeCounts: {
      approved_test: 0,
      ready_for_review: 0,
      generating: 0,
      no_offer: 0,
      blocked: 0,
      draft: 0,
    },
    segmentReach: {},
    segmentCustomers: {},
  };

  for (const c of campaigns) {
    stats.customersAnalyzed += c.audienceSize;
    stats.smsCount += c.smsCount;
    stats.emailCount += c.emailCount;
    stats.triggerCounts[c.triggerType] = (stats.triggerCounts[c.triggerType] || 0) + 1;
    stats.outcomeCounts[c.status] = (stats.outcomeCounts[c.status] || 0) + 1;
    for (const [seg, count] of Object.entries(c.segmentSummary || {})) {
      stats.segmentCustomers[seg] = (stats.segmentCustomers[seg] || 0) + count;
      stats.segmentReach[seg] = (stats.segmentReach[seg] || 0) + 1;
    }
  }

  // Approved campaigns reach their full audience; pending/rejected do not.
  const approvedCampaigns = campaigns.filter((c) => c.status === "approved_test");
  stats.customersApproved = approvedCampaigns.reduce((sum, c) => sum + c.audienceSize, 0);

  const couldHaveApproved = campaigns.filter(
    (c) => c.status === "approved_test" || c.status === "ready_for_review",
  ).length;
  stats.approvalRate = couldHaveApproved === 0 ? 0 : approvedCampaigns.length / couldHaveApproved;
  stats.reachRate =
    stats.customersAnalyzed === 0 ? 0 : stats.customersApproved / stats.customersAnalyzed;

  return stats;
}

function TriggerFilterBar({
  options,
  selected,
  onToggle,
  onClear,
}: {
  options: Array<[string, number]>;
  selected: Set<string>;
  onToggle: (t: string) => void;
  onClear: () => void;
}) {
  return (
    <InvestorCard className="surface">
      <InvestorCardContent className="flex flex-wrap items-center gap-2 p-4">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Trigger
        </span>
        {options.map(([t, n]) => {
          const active = selected.has(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => onToggle(t)}
              className={cn(
                "transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full",
                active ? "" : "opacity-70 hover:opacity-100",
              )}
              aria-pressed={active}
              title={active ? "Click to remove from filter" : "Click to filter to this trigger only"}
            >
              <span className="inline-flex items-center gap-1">
                <TriggerBadge triggerType={t} variant="chip" />
                <span className="rounded-full bg-background/80 px-1 text-[10px] font-medium text-muted-foreground">
                  {n}
                </span>
              </span>
            </button>
          );
        })}
        {selected.size > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="ml-auto h-7 px-2 text-xs"
          >
            <X className="mr-1 size-3" />
            Clear filter
          </Button>
        )}
        {selected.size === 0 && (
          <span className="ml-auto text-[11px] text-muted-foreground">
            click a trigger to filter the campaign list
          </span>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

function KpiTiles({ stats }: { stats: ComputedStats }) {
  return (
    <div className="stagger-children grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <KpiTile
        icon={<BarChart3 className="size-4" />}
        label="Campaigns"
        value={formatNumber(stats.totalCampaigns)}
        sub={
          stats.totalCampaigns === 0
            ? "No activity in this range"
            : `${stats.smsCount + stats.emailCount} message${stats.smsCount + stats.emailCount === 1 ? "" : "s"} drafted`
        }
        highlight
      />
      <KpiTile
        icon={<Users className="size-4" />}
        label="Customers analyzed"
        value={formatNumber(stats.customersAnalyzed)}
        sub={
          stats.customersAnalyzed === 0
            ? "Run intelligence refresh to populate"
            : "Across all targeted segments"
        }
        tone="info"
      />
      <KpiTile
        icon={<CheckCircle2 className="size-4" />}
        label="Reached after approval"
        value={formatNumber(stats.customersApproved)}
        sub={
          stats.customersAnalyzed === 0
            ? "—"
            : `${formatPercent(stats.reachRate)} of analyzed`
        }
        tone="good"
      />
      <KpiTile
        icon={<ShieldCheck className="size-4" />}
        label="Approval rate"
        value={formatPercent(stats.approvalRate)}
        sub={`${stats.outcomeCounts.approved_test} approved · ${stats.outcomeCounts.ready_for_review} pending`}
        tone={stats.approvalRate >= 0.5 ? "good" : "warn"}
      />
    </div>
  );
}

function KpiTile({
  icon,
  label,
  value,
  sub,
  tone = "neutral",
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "neutral" | "good" | "warn" | "info";
  highlight?: boolean;
}) {
  const toneAccent: Record<NonNullable<typeof tone>, string> = {
    neutral: "bg-primary/10 text-primary",
    good: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warn: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  };
  return (
    <SpotlightCard
      className={cn(
        "surface card-lift relative h-full overflow-hidden rounded-2xl",
        highlight && "ring-1 ring-primary/15",
      )}
    >
      {highlight && (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      )}
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
          <p className="text-3xl font-bold tabular-nums tracking-tight">{value}</p>
          {sub && <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl shadow-sm", toneAccent[tone])}>
          {icon}
        </div>
      </div>
    </SpotlightCard>
  );
}

// ---------------------------------------------------------------------------
// Segment breakdown — donut + legend
// ---------------------------------------------------------------------------

function SegmentBreakdown({ stats }: { stats: ComputedStats }) {
  const entries = Object.entries(stats.segmentCustomers).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  entries.sort((a, b) => b[1] - a[1]);

  return (
    <InvestorCard className="surface h-full">
      <InvestorCardHeader className="border-b border-border/40 bg-muted/15 pb-4">
        <InvestorCardTitle className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <Users className="size-4" />
          </span>
          Customer segments targeted
        </InvestorCardTitle>
      </InvestorCardHeader>
      <InvestorCardContent className="pt-5">
        {entries.length === 0 ? (
          <EmptyState message="No segments targeted in this range yet." />
        ) : (
          <div className="grid gap-8 sm:grid-cols-[156px_1fr] sm:items-center">
            <ChartDonut entries={entries} total={total} />
            <ul className="space-y-1">
              {entries.map(([seg, count]) => {
                const meta = SEGMENT_LABELS[seg] || { label: seg, color: "text-foreground" };
                return (
                  <SegmentLegendRow
                    key={seg}
                    seg={seg}
                    count={count}
                    total={total}
                    label={meta.label}
                    colorClass={meta.color}
                  />
                );
              })}
            </ul>
          </div>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

// ---------------------------------------------------------------------------
// Outcome breakdown — segmented horizontal bar
// ---------------------------------------------------------------------------

function OutcomeBreakdown({ stats }: { stats: ComputedStats }) {
  const total = stats.totalCampaigns;
  // Note: `key` is typed as plain `string` rather than `BusinessCampaignStatus`
  // because TypeScript's literal-narrowing through `.filter(...)` on an
  // explicitly-typed array literal doesn't always retain the narrow type.
  // The string is only used for React keys + icon lookup, no logical impact.
  const items: Array<{
    key: string;
    label: string;
    count: number;
    barClass: string;
    chipClass: string;
    icon: React.ReactNode;
  }> = [
    {
      key: "approved_test",
      label: "Approved",
      count: stats.outcomeCounts.approved_test,
      barClass: "bg-emerald-500",
      chipClass: TONE_CHIP.good,
      icon: <CheckCircle2 className="size-3.5" />,
    },
    {
      key: "ready_for_review",
      label: "Pending approval",
      count: stats.outcomeCounts.ready_for_review,
      barClass: "bg-amber-500",
      chipClass: TONE_CHIP.warn,
      icon: <Clock className="size-3.5" />,
    },
    {
      key: "no_offer",
      label: "Skipped",
      count: stats.outcomeCounts.no_offer,
      barClass: "bg-muted-foreground/40",
      chipClass: TONE_CHIP.neutral,
      icon: <Activity className="size-3.5" />,
    },
    {
      key: "blocked",
      label: "Blocked",
      count: stats.outcomeCounts.blocked,
      barClass: "bg-destructive",
      chipClass: TONE_CHIP.bad,
      icon: <ShieldAlert className="size-3.5" />,
    },
    {
      key: "generating",
      label: "Generating",
      count: stats.outcomeCounts.generating,
      barClass: "bg-sky-500",
      chipClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
      icon: <Sparkles className="size-3.5" />,
    },
  ].filter((i) => i.count > 0);

  return (
    <InvestorCard className="surface h-full">
      <InvestorCardHeader className="border-b border-border/40 bg-muted/15 pb-4">
        <InvestorCardTitle className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="size-4" />
          </span>
          Decision outcomes
        </InvestorCardTitle>
      </InvestorCardHeader>
      <InvestorCardContent className="pt-5">
        {items.length === 0 ? (
          <EmptyState message="No decisions to summarise yet." />
        ) : (
          <div className="space-y-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted shadow-inner ring-1 ring-border/40">
              {items.map((it) => {
                const pct = total === 0 ? 0 : it.count / total;
                return (
                  <span
                    key={it.key}
                    className={cn("block transition", it.barClass)}
                    style={{ width: `${pct * 100}%` }}
                    title={`${it.label}: ${it.count}`}
                  />
                );
              })}
            </div>
            <ul className="space-y-2">
              {items.map((it) => {
                const pct = total === 0 ? 0 : it.count / total;
                return (
                  <li key={it.key} className="flex items-center justify-between gap-2 text-sm">
                    <Badge variant="outline" className={cn("gap-1.5", it.chipClass)}>
                      {it.icon}
                      {it.label}
                    </Badge>
                    <span className="tabular-nums text-muted-foreground">
                      {formatNumber(it.count)}{" "}
                      <span className="text-[11px]">({formatPercent(pct)})</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

// ---------------------------------------------------------------------------
// Campaign log
// ---------------------------------------------------------------------------

function CampaignLogTable({
  campaigns,
  branchName,
  branchTimezone,
}: {
  campaigns: BusinessCampaign[];
  branchName: string;
  branchTimezone: string;
}) {
  void branchName;
  return (
    <InvestorCard accent className="surface">
      <InvestorCardHeader className="border-b border-border/40 bg-muted/15">
        <InvestorCardTitle className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 className="size-4" />
          </span>
          Campaign log
        </InvestorCardTitle>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {formatNumber(campaigns.length)} campaign{campaigns.length === 1 ? "" : "s"}
        </span>
      </InvestorCardHeader>
      <InvestorCardContent className="px-0 pt-0">
        {campaigns.length === 0 ? (
          <div className="px-4 pb-4">
            <EmptyState
              message="No campaigns in this range."
              hint="Try a longer time window or clear filters."
            />
          </div>
        ) : (
          <>
          {/* Desktop: full dense table (md and up) */}
          <div className="hidden overflow-x-auto md:block">
            <Table className="investor-table">
              <TableHeader>
                <TableRow className="border-b border-border/60 bg-muted/20">
                  <TableHead className="min-w-[260px]">Campaign</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="text-right">Audience</TableHead>
                  <TableHead>Channels</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((c) => {
                  const segmentEntries = Object.entries(c.segmentSummary || {})
                    .filter(([, v]) => v > 0)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3);
                  return (
                    <TableRow
                      key={c.id}
                      className="group transition-colors hover:bg-accent/30"
                    >
                      <TableCell>
                        <p className="line-clamp-1 font-medium">{cleanTitle(c.title)}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <TriggerBadge triggerType={c.triggerType} variant="chip" />
                          {segmentEntries.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="flex flex-wrap gap-1">
                                {segmentEntries.map(([seg, count]) => (
                                  <span key={seg} className="inline-flex items-center gap-1">
                                    <span
                                      className={cn(
                                        "inline-block size-1.5 rounded-full",
                                        segmentDotClass(seg),
                                      )}
                                      aria-hidden
                                    />
                                    {SEGMENT_LABELS[seg]?.label || seg}
                                    <span className="text-[10px] tabular-nums">{count}</span>
                                  </span>
                                ))}
                              </span>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatRelative(c.createdAt)}
                        <p className="text-[10px]">
                          {formatRestaurantDateTime(c.createdAt, branchTimezone)}
                        </p>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span className="font-medium">{formatNumber(c.audienceSize)}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {c.smsCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <MessageSquare className="size-3" />
                              {c.smsCount}
                            </Badge>
                          )}
                          {c.emailCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <Mail className="size-3" />
                              {c.emailCount}
                            </Badge>
                          )}
                          {c.smsCount === 0 && c.emailCount === 0 && (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status={c.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="opacity-70 transition-opacity group-hover:opacity-100"
                        >
                          <Link href={`/studio/campaigns/${encodeURIComponent(c.id)}`}>
                            Open{" "}
                            <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile: stacked card list (below md) — same data, thumb-friendly */}
          <ul className="space-y-3 px-4 pb-4 md:hidden">
            {campaigns.map((c) => {
              const segmentEntries = Object.entries(c.segmentSummary || {})
                .filter(([, v]) => v > 0)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3);
              return (
                <li key={c.id}>
                  <Link
                    href={`/studio/campaigns/${encodeURIComponent(c.id)}`}
                    className="card-lift group block rounded-2xl border border-border/50 bg-card/95 p-4 transition hover:border-primary/25"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="line-clamp-2 font-medium leading-snug">
                        {cleanTitle(c.title)}
                      </p>
                      <StatusPill status={c.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <TriggerBadge triggerType={c.triggerType} variant="chip" />
                      {segmentEntries.length > 0 && (
                        <>
                          <span>·</span>
                          {segmentEntries.map(([seg, count]) => (
                            <span key={seg} className="inline-flex items-center gap-1">
                              <span
                                className={cn(
                                  "inline-block size-1.5 rounded-full",
                                  segmentDotClass(seg),
                                )}
                                aria-hidden
                              />
                              {SEGMENT_LABELS[seg]?.label || seg}
                              <span className="text-[10px] tabular-nums">{count}</span>
                            </span>
                          ))}
                        </>
                      )}
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3 border-t border-border/40 pt-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          Audience
                        </p>
                        <p className="mt-0.5 text-base font-bold tabular-nums tracking-tight">
                          {formatNumber(c.audienceSize)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
                          {c.smsCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <MessageSquare className="size-3" />
                              {c.smsCount}
                            </Badge>
                          )}
                          {c.emailCount > 0 && (
                            <Badge variant="outline" className="gap-1">
                              <Mail className="size-3" />
                              {c.emailCount}
                            </Badge>
                          )}
                          {c.smsCount === 0 && c.emailCount === 0 && (
                            <span className="text-muted-foreground">No messages</span>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {formatRelative(c.createdAt)}
                        </span>
                      </div>
                    </div>
                    <span className="mt-3 inline-flex items-center text-xs font-medium text-primary">
                      Open campaign
                      <ArrowRight className="ml-1 size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          </>
        )}
      </InvestorCardContent>
    </InvestorCard>
  );
}

function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/60 bg-muted/20 py-12 text-center">
      <span className="grid size-10 place-items-center rounded-xl bg-muted/60 text-muted-foreground/50">
        <BarChart3 className="size-5" />
      </span>
      <p className="text-sm font-medium">{message}</p>
      {hint && <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function cleanTitle(title: string): string {
  // Defensive guard for legacy records where text encoding got mangled.
  if (!title) return "Campaign";
  const trimmed = title.trim();
  if (!trimmed) return "Campaign";
  // Replace U+FFFD replacement-character with em-dash so investor demos
  // don't show �. Also collapse stray "?" suspected to be em-dash mangling.
  return trimmed
    .replace(/\uFFFD/g, "—")
    .replace(/ \? /g, " — ");
}

function formatRelative(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diffSec = (Date.now() - t) / 1000;
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 7 * 86400) return `${Math.floor(diffSec / 86400)}d ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
